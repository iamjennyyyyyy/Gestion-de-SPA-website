const { Pool, types } = require("pg");

// DATE (oid 1082) → "YYYY-MM-DD" tal cual, sin pasar por Date/zona horaria
types.setTypeParser(1082, (v) => v);

const pool = new Pool({
  host: "localhost",
  user: "postgres",
  password: "postNicky",
  database: "SPA_Services",
  port: 5432,
});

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