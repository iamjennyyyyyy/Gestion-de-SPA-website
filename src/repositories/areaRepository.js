
const pool = require("../config/database");
const { setActivo, limpiarFijosHuerfanos } = require("./archivo");

const AREA_SELECT = `
  SELECT a.idarea, a.nombre, a.activo, COALESCE(f.total, 0)::int AS cantidadpersonalfijo,
         (SELECT count(*) FROM categorias k WHERE k.idarea = a.idarea AND k.activo)::int AS categorias
  FROM areas a
  LEFT JOIN (
    SELECT epa.idarea, COUNT(*) AS total
    FROM empleadosporarea epa
    JOIN empleados e ON e.idempleado = epa.idempleado
    WHERE e.esfijo = true
    GROUP BY epa.idarea
  ) f ON f.idarea = a.idarea`;

class AreaRepository {
  

async listarTodos(inc = false) {
  return (await pool.query(`${AREA_SELECT} ${inc ? "" : "WHERE a.activo"} ORDER BY a.nombre`)).rows;
}async buscarPorId(id)    { return (await pool.query(`${AREA_SELECT} WHERE a.idarea = $1`, [id])).rows[0]; }
async buscarPorNombre(n) { return (await pool.query(`${AREA_SELECT} WHERE a.nombre = $1`, [n])).rows[0]; }

async eliminarMigrando(id, migrarA) {
  return pool.withTransaction(async (c) => {
    if (migrarA) {
      await c.query("UPDATE categorias SET idarea = $1 WHERE idarea = $2", [migrarA, id]);
      await c.query(
        `INSERT INTO empleadosporarea (idempleado, idarea)
         SELECT idempleado, $1::int FROM empleadosporarea WHERE idarea = $2
         ON CONFLICT DO NOTHING`, [migrarA, id]);
    }
    await c.query("DELETE FROM empleadosporarea WHERE idarea = $1", [id]);
    const r = await c.query("DELETE FROM areas WHERE idarea = $1 RETURNING *", [id]);
    return r.rows[0];
  });
}

  //RELACION EMPLEADOS POR AREA / AREA - EMPLEADOS
  async buscarEmpleadosPorArea(idArea) {
    const result = await pool.query(
      `SELECT e.idempleado, e.nombre, e.dni, e.especialidad, e.esfijo, e.horastrabajo, e.direccion, e.telefono
            FROM empleados e
            INNER JOIN empleadosPorArea epa ON epa.idempleado = e.idempleado
            WHERE epa.idarea = $1
            ORDER BY e.nombre`,
      [idArea],
    );
    return result.rows;
  }
  //USAR METODO PARA FORMULARIOS
  async buscarEmpleadosSuplentesPorArea(idArea) {
    const result = await pool.query(
      `SELECT e.idempleado, e.nombre, e.dni, e.especialidad, e.esfijo, e.horastrabajo, e.direccion, e.telefono
            FROM empleados e
            INNER JOIN empleadosPorArea epa ON epa.idempleado = e.idempleado
            WHERE epa.idarea = $1 AND e.esfijo = false
            ORDER BY e.nombre`,
      [idArea],
    );
    return result.rows;
  }

  async buscarAreasDeUnEmpleado(idEmpleado) {
    const result = await pool.query(
      `SELECT a.idarea, a.nombre
            FROM areas a
            INNER JOIN empleadosPorArea epa ON epa.idarea = a.idarea
            WHERE epa.idempleado = $1
            ORDER BY a.nombre`,
      [idEmpleado],
    );
    return result.rows;
  }

  async asignarEmpleadoAUnArea(idEmpleado, idArea) {
    const result = await pool.query(
      `INSERT INTO empleadosporarea (idempleado, idarea)
            VALUES ($1, $2) RETURNING *`,
      [idEmpleado, idArea],
    );
    return result.rows[0];
  }

  async desasignarEmpleadoDeUnArea(idEmpleado, idArea) {
    const result = await pool.query(
      `DELETE FROM empleadosporarea
            WHERE idempleado = $1 AND idarea = $2 RETURNING *`,
      [idEmpleado, idArea],
    );
    return result.rows[0];
  }

  async existeRelacion(idEmpleado, idArea) {
    const result = await pool.query(
      `SELECT *
            FROM empleadosporarea
            WHERE idempleado = $1 AND idarea = $2`,
      [idEmpleado, idArea],
    );
    return result.rows[0];
  }

  async crear(datos) {
    const valores = [];
    const campos = [];

    if (datos.nombre !== undefined) {
      campos.push(`nombre`);
      valores.push(datos.nombre);
    }

    if (campos.length === 0) {
      throw new Error("No hay datos para crear el área");
    }

    const placeholders = valores.map((_, i) => `$${i + 1}`).join(", ");
    const query = `INSERT INTO areas (${campos.join(", ")}) VALUES (${placeholders}) RETURNING *`;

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

    if (datos.cantidadpersonalfijo !== undefined) {
      sets.push(`cantidadpersonalfijo = $${contador}`);
      valores.push(datos.cantidadpersonalfijo);
      contador++;
    }

    if (sets.length === 0) {
      throw new Error("No hay datos para actualizar");
    }

    valores.push(id);
    const query = `UPDATE areas SET ${sets.join(", ")} WHERE idarea = $${contador} RETURNING *`;

    const result = await pool.query(query, valores);
    return result.rows[0];
  }



async eliminar(id, migrarA) {
  return pool.withTransaction(async (c) => {
    const n = (await c.query(
      "SELECT count(*)::int AS n FROM categorias WHERE idarea = $1 AND activo", [id])).rows[0].n;
    if (n > 0 && !migrarA)
      throw new Error("Esta área tiene categorías: elige el área a la que pasan");
    if (migrarA) {
      await c.query("UPDATE categorias SET idarea = $1 WHERE idarea = $2 AND activo", [migrarA, id]);
      await c.query(
        `INSERT INTO empleadosporarea (idempleado, idarea)
         SELECT idempleado, $1::int FROM empleadosporarea WHERE idarea = $2
         ON CONFLICT DO NOTHING`, [migrarA, id]);
    }
    await c.query("DELETE FROM empleadosporarea WHERE idarea = $1", [id]);
    await limpiarFijosHuerfanos(c);
    return await setActivo("areas", id, false, c);
  });
}
  async obtenerTodosEmpleadosPorArea(idArea) {
    const result = await pool.query(
      `SELECT e.idempleado, e.nombre, e.dni, e.especialidad, e.esfijo, e.horastrabajo, e.direccion, e.telefono
            FROM empleados e
            INNER JOIN empleadosPorArea epa ON epa.idempleado = e.idempleado
            WHERE epa.idarea = $1
            ORDER BY e.nombre`,
      [idArea],
    );
    return result.rows;
  }
  async desasignarEmpleadoDeUnArea(idArea, idEmpleado) {
    // Primero verificar si existe la asignación
    const asignacion = await pool.query(
      "SELECT * FROM empleadosporarea WHERE idarea = $1 AND idempleado = $2",
      [idArea, idEmpleado],
    );

    if (asignacion.rows.length === 0) {
      throw new Error("El empleado no está asignado a esta área");
    }

    // Si existe, proceder a eliminar
    const result = await pool.query(
      "DELETE FROM empleadosporarea WHERE idarea = $1 AND idempleado = $2 RETURNING *",
      [idArea, idEmpleado],
    );

    if (result.rowCount === 0) {
      throw new Error("No se pudo desasignar el empleado del área");
    }

    return {
      rowCount: result.rowCount,
      data: result.rows[0],
      message: "Empleado desasignado correctamente",
    };
  }
}

module.exports = new AreaRepository();
