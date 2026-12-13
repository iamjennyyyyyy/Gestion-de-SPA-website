const pool = require("../config/database");
const { setActivo } = require("./archivo");

class DistritoRepository {
  async listarTodos(inc = false) {
  const result = await pool.query(
    `SELECT d.iddistrito, d.nombre, d.activo,
            (SELECT count(*) FROM empleados e
              WHERE e.iddistrito = d.iddistrito AND e.activo)::int AS empleados
     FROM distritos d
     ${inc ? "" : "WHERE d.activo"}
     ORDER BY d.iddistrito`,
  );
  return result.rows;
}

  async buscarPorId(id) {
    const result = await pool.query(
      "SELECT * FROM distritos WHERE iddistrito = $1",
      [id],
    );
    return result.rows[0];
  }

  async buscarPorNombre(nombre) {
    const result = await pool.query(
      "SELECT * FROM distritos WHERE nombre = $1",
      [nombre],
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
      throw new Error("No hay datos para crear el distrito");
    }

    const placeholders = valores.map((_, i) => `$${i + 1}`).join(", ");
    const query = `INSERT INTO distritos (${campos.join(", ")}) VALUES (${placeholders}) RETURNING *`;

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

    if (sets.length === 0) {
      throw new Error("No hay datos para actualizar");
    }

    valores.push(id);
    const query = `UPDATE distritos SET ${sets.join(", ")} WHERE iddistrito = $${contador} RETURNING *`;

    const result = await pool.query(query, valores);
    return result.rows[0];
  }

  async eliminar(id, migrarA) {
  return pool.withTransaction(async (c) => {
    const n = (await c.query(
      "SELECT count(*)::int AS n FROM empleados WHERE iddistrito = $1 AND activo", [id])).rows[0].n;
    if (n > 0) {
      if (!migrarA) throw new Error("Este distrito tiene empleados: elige el distrito al que pasan");
      await c.query("UPDATE empleados SET iddistrito = $1 WHERE iddistrito = $2 AND activo", [migrarA, id]);
    }
    return await setActivo("distritos", id, false, c);
  });
}

  async reasignarEmpleados(origenId, destinoId) {
  const result = await pool.query(
    `UPDATE empleados SET iddistrito = $1 WHERE iddistrito = $2 AND activo RETURNING *`,
    [destinoId, origenId],
  );
  return result.rows;
}

  
  async eliminarMigrando(id, migrarA) {
  return pool.withTransaction(async (c) => {
    if (migrarA) await c.query("UPDATE empleados SET iddistrito = $1 WHERE iddistrito = $2", [migrarA, id]);
    const r = await c.query("DELETE FROM distritos WHERE iddistrito = $1 RETURNING *", [id]);
    return r.rows[0];
  });
}

async buscarEmpleadosPorDistrito(idDistrito) {
  const r = await pool.query(
    "SELECT idempleado, nombre, especialidad, esfijo FROM empleados WHERE iddistrito = $1 AND activo ORDER BY nombre",
    [idDistrito]);
  return r.rows;
}
}

module.exports = new DistritoRepository();
