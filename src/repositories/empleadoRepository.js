const pool = require("../config/database");
const { setActivo } = require("./archivo");
const EMP_SELECT = `
  SELECT e.idempleado, e.nombre, e.dni, e.telefono, e.especialidad, e.direccion,
         e.horastrabajo, e.esfijo, e.activo, e.iddistrito, d.nombre AS distritonombre,
         COALESCE(string_agg(a.nombre, ', ' ORDER BY a.nombre), '') AS areas
  FROM empleados e
  LEFT JOIN distritos d ON d.iddistrito = e.iddistrito
  LEFT JOIN empleadosporarea epa ON epa.idempleado = e.idempleado
  LEFT JOIN areas a ON a.idarea = epa.idarea`;
const EMP_GROUP = " GROUP BY e.idempleado, d.nombre";

class EmpleadoRepository {
  

async listarTodos(inc = false) {
  return (await pool.query(
    `${EMP_SELECT} ${inc ? "" : "WHERE e.activo"}${EMP_GROUP} ORDER BY e.nombre`)).rows;
}

async listarPaginado({ inc = false, q, limit, offset }) {
  const vals = [];
  const cond = [];
  if (!inc) cond.push("e.activo");
  if (q) {
    vals.push(`%${q}%`);
    const p = `$${vals.length}`;
    cond.push(`(e.nombre ILIKE ${p} OR e.dni ILIKE ${p} OR e.especialidad ILIKE ${p})`);
  }
  const where = cond.length ? `WHERE ${cond.join(" AND ")}` : "";
  const total = (
    await pool.query(`SELECT count(*)::int AS n FROM empleados e ${where}`, vals)
  ).rows[0].n;
  vals.push(limit, offset);
  const rows = (
    await pool.query(
      `${EMP_SELECT} ${where}${EMP_GROUP}
        ORDER BY e.nombre, e.idempleado
        LIMIT $${vals.length - 1} OFFSET $${vals.length}`,
      vals,
    )
  ).rows;
  return { rows, total };
}

async buscarPorId(id)    { return (await pool.query(`${EMP_SELECT} WHERE e.idempleado = $1${EMP_GROUP}`, [id])).rows[0]; }
async buscarPorNombre(n) { return (await pool.query(`${EMP_SELECT} WHERE e.nombre = $1${EMP_GROUP}`, [n])).rows[0]; }
async buscarPorDNI(dni)  { return (await pool.query(`${EMP_SELECT} WHERE e.dni = $1${EMP_GROUP}`, [dni])).rows[0]; }

async eliminarConAsignaciones(id) {
  return pool.withTransaction(async (c) => {
    await c.query("DELETE FROM empleadosfijosportratamiento WHERE idempleadofijo = $1", [id]);
    await c.query("DELETE FROM empleadosporarea WHERE idempleado = $1", [id]);
    const r = await c.query("DELETE FROM empleados WHERE idempleado = $1 RETURNING *", [id]);
    return r.rows[0];
  });
}

  async crear(datos) {
    const valores = [];
    const campos = [];

    if (datos.nombre !== undefined) {
      campos.push(`nombre`);
      valores.push(datos.nombre);
    }

    if (datos.especialidad !== undefined) {
      campos.push(`especialidad`);
      valores.push(datos.especialidad);
    }

    if (datos.horastrabajo !== undefined) {
      campos.push(`horastrabajo`);
      valores.push(datos.horastrabajo);
    }

    if (datos.direccion !== undefined) {
      campos.push(`direccion`);
      valores.push(datos.direccion);
    }

    if (datos.dni !== undefined) {
      campos.push(`dni`);
      valores.push(datos.dni);
    }

    if (datos.telefono !== undefined) {
      campos.push(`telefono`);
      valores.push(datos.telefono);
    }

    if (datos.iddistrito !== undefined) {
      campos.push(`iddistrito`);
      valores.push(datos.iddistrito);
    }

    if (datos.esfijo !== undefined) {
      campos.push(`esfijo`);
      valores.push(datos.esfijo);
    }

    if (campos.length === 0) {
      throw new Error("No hay datos para crear el empleado");
    }

    const placeholders = valores.map((_, i) => `$${i + 1}`).join(", ");
    const query = `INSERT INTO empleados (${campos.join(", ")}) VALUES (${placeholders}) RETURNING *`;

    const result = await pool.query(query, valores);
    return result.rows[0];
  }

  async actualizar(id, datos) {
    const valores = [];
    const sets = [];
    let contador = 1;

    if (datos.nombre !== undefined) {
      sets.push(`nombre = $${contador}`);
      valores.push(datos.nombre);
      contador++;
    }

    if (datos.especialidad !== undefined) {
      sets.push(`especialidad = $${contador}`);
      valores.push(datos.especialidad);
      contador++;
    }

    if (datos.horastrabajo !== undefined) {
      sets.push(`horastrabajo = $${contador}`);
      valores.push(datos.horastrabajo);
      contador++;
    }

    if (datos.direccion !== undefined) {
      sets.push(`direccion = $${contador}`);
      valores.push(datos.direccion);
      contador++;
    }

    if (datos.dni !== undefined) {
      sets.push(`dni = $${contador}`);
      valores.push(datos.dni);
      contador++;
    }

    if (datos.telefono !== undefined) {
      sets.push(`telefono = $${contador}`);
      valores.push(datos.telefono);
      contador++;
    }

    if (datos.iddistrito !== undefined) {
      sets.push(`iddistrito = $${contador}`);
      valores.push(datos.iddistrito);
      contador++;
    }

    if (datos.esfijo !== undefined) {
      sets.push(`esfijo = $${contador}`);
      valores.push(datos.esfijo);
      contador++;
    }

    if (sets.length === 0) {
      throw new Error("No hay datos para actualizar");
    }

    valores.push(id);
    const query = `UPDATE empleados SET ${sets.join(", ")} WHERE idempleado = $${contador} RETURNING *`;

    const result = await pool.query(query, valores);
    return result.rows[0];
  }

  async eliminar(id) {
  return pool.withTransaction(async (c) => {
    await c.query("DELETE FROM empleadosfijosportratamiento WHERE idempleadofijo = $1", [id]);
    await c.query("DELETE FROM empleadosporarea WHERE idempleado = $1", [id]); // el trigger recalcula conteos
    return await setActivo("empleados", id, false, c);
  });
}

  async cambiarEsFijo(id, esFijo) {
    const result = await pool.query(
      `UPDATE empleados SET esfijo = $1 WHERE idempleado = $2 RETURNING *`,
      [esFijo, id],
    );
    return result.rows[0];
  }

  // NUEVO MÉTODO: Eliminar empleado de todos los tratamientos fijos
  async eliminarDeTratamientosFijos(idEmpleado) {
    const result = await pool.query(
      `DELETE FROM empleadosfijosportratamiento WHERE idempleadofijo = $1 RETURNING *`,
      [idEmpleado],
    );
    return result.rows;
  }
}

module.exports = new EmpleadoRepository();
