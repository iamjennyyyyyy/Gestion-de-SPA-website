const { Pool, types } = require("pg");
const { db, TIMEZONE } = require("./env");

types.setTypeParser(1082, (v) => v); // DATE → "YYYY-MM-DD"

// La zona horaria se fija al abrir cada conexión (parámetro de arranque de PostgreSQL),
// sin consultas extra. Los triggers comparan con "ahora" y deben coincidir con Node.
const pool = new Pool({ ...db, options: `-c TimeZone=${TIMEZONE}` });

pool.withTransaction = async (fn) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
};

module.exports = pool;