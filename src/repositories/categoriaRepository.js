const pool = require("../config/database");
const SELECT = `SELECT c.idcategoria, c.nombre, c.nombre AS categorianombre, c.idarea, a.nombre AS areanombre, c.activo 
(SELECT count(*) FROM tratamientos t WHERE t.idcategoria = c.idcategoria AND t.activo)::int AS tratamientos
                FROM categorias c INNER JOIN areas a ON c.idarea = a.idarea`;

class CategoriaRepository {
  

async listarTodos()        { return (await pool.query(`${SELECT} ORDER BY c.nombre`)).rows; }
async buscarPorId(id)      { return (await pool.query(`${SELECT} WHERE c.idcategoria = $1`, [id])).rows[0]; }
async buscarPorNombre(n)   { return (await pool.query(`${SELECT} WHERE c.nombre = $1`, [n])).rows[0]; }
async buscarPorArea(idArea){ return (await pool.query(`${SELECT} WHERE c.idarea = $1 ORDER BY c.nombre`, [idArea])).rows; }

async eliminarMigrando(id, migrarA) {
  return pool.withTransaction(async (c) => {
    if (migrarA) await c.query("UPDATE tratamientos SET idcategoria = $1 WHERE idcategoria = $2", [migrarA, id]);
    const r = await c.query("DELETE FROM categorias WHERE idcategoria = $1 RETURNING *", [id]);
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

    if (datos.idarea !== undefined) {
      campos.push(`idarea`);
      valores.push(datos.idarea);
    }

    if (campos.length === 0) {
      throw new Error("No hay datos para crear la categoría");
    }

    const placeholders = valores.map((_, i) => `$${i + 1}`).join(", ");
    const query = `INSERT INTO categorias (${campos.join(", ")}) VALUES (${placeholders}) RETURNING *`;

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

    if (datos.idarea !== undefined) {
      sets.push(`idarea = $${contador}`);
      valores.push(datos.idarea);
      contador++;
    }

    if (sets.length === 0) {
      throw new Error("No hay datos para actualizar");
    }

    valores.push(id);
    const query = `UPDATE categorias SET ${sets.join(", ")} WHERE idcategoria = $${contador} RETURNING *`;

    const result = await pool.query(query, valores);
    return result.rows[0];
  }

  async eliminar(id) {
    const result = await pool.query(
      "DELETE FROM categorias WHERE idcategoria = $1 RETURNING *",
      [id],
    );
    return result.rows[0];
  }
  async cambiarDeArea(idCategoria, idAreaNueva) {
    const result = await pool.query(
      `UPDATE categorias SET idarea = $1 WHERE idcategoria = $2 RETURNING *`,
      [idAreaNueva, idCategoria],
    );
    return result.rows[0];
  }
}

module.exports = new CategoriaRepository();
