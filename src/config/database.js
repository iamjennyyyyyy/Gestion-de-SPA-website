const { Pool, types } = require("pg");
const { db } = require("./env");

types.setTypeParser(1082, (v) => v); // DATE → "YYYY-MM-DD"

const pool = new Pool(db);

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