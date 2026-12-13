const pool = require("../config/database");

const COLS = "idusuario, username, rol, activo, created_at";

class UsuarioRepository {
  async listarTodos() {
    return (await pool.query(`SELECT ${COLS} FROM usuarios ORDER BY username`)).rows;
  }

  async buscarPorId(id) {
    return (await pool.query(`SELECT ${COLS} FROM usuarios WHERE idusuario = $1`, [id])).rows[0];
  }

  // Incluye hash y salt: solo para login y cambio de contraseña
  async buscarConCredenciales(id) {
    return (await pool.query("SELECT * FROM usuarios WHERE idusuario = $1", [id])).rows[0];
  }

  async buscarPorUsername(username) {
    return (await pool.query("SELECT * FROM usuarios WHERE username = $1", [username])).rows[0];
  }

  async crear({ username, rol, contrasena, salt }) {
    const r = await pool.query(
      `INSERT INTO usuarios (username, rol, contrasena, salt) VALUES ($1, $2, $3, $4) RETURNING ${COLS}`,
      [username, rol, contrasena, salt],
    );
    return r.rows[0];
  }

  async actualizarPassword(id, contrasena, salt) {
    await pool.query("UPDATE usuarios SET contrasena = $1, salt = $2 WHERE idusuario = $3", [contrasena, salt, id]);
  }

  // Cambia rol y/o activo garantizando que siempre quede un administrador activo.
  // Bloquea las filas de administradores para que dos cambios simultáneos no se salten la regla.
  async cambiarProtegido(id, cambios) {
    return pool.withTransaction(async (c) => {
      await c.query("SELECT idusuario FROM usuarios WHERE rol = 'administrador' AND activo FOR UPDATE");
      const cur = (await c.query("SELECT idusuario, rol, activo FROM usuarios WHERE idusuario = $1 FOR UPDATE", [id])).rows[0];
      if (!cur) throw new Error("Usuario no encontrado");

      const rol = cambios.rol ?? cur.rol;
      const activo = cambios.activo ?? cur.activo;
      const eraAdmin = cur.rol === "administrador" && cur.activo;
      const seraAdmin = rol === "administrador" && activo;
      if (eraAdmin && !seraAdmin) {
        const otros = (await c.query(
          "SELECT count(*)::int AS n FROM usuarios WHERE rol = 'administrador' AND activo AND idusuario <> $1", [id],
        )).rows[0].n;
        if (otros === 0) throw new Error("Debe quedar al menos un administrador activo");
      }
      const r = await c.query(
        `UPDATE usuarios SET rol = $1, activo = $2 WHERE idusuario = $3 RETURNING ${COLS}`, [rol, activo, id],
      );
      return r.rows[0];
    });
  }
}

module.exports = new UsuarioRepository();