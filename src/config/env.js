const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", "..", ".env") });

const need = (k) => {
  const v = process.env[k];
  if (!v) throw new Error(`Falta la variable ${k} en el archivo .env`);
  return v;
};

const isProd = process.env.NODE_ENV === "production";
const JWT_SECRET = need("JWT_SECRET");
if (isProd && JWT_SECRET.length < 32)
  throw new Error("JWT_SECRET debe tener al menos 32 caracteres en producción");

// La BD debe usar la misma zona horaria que Node: los triggers comparan con "ahora"
const TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
module.exports = {
  isProd,
  TIMEZONE,
  PORT: Number(process.env.PORT) || 3000,
  JWT_SECRET,
  db: {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 5432,
    user: need("DB_USER"),
    password: need("DB_PASSWORD"),
    database: need("DB_NAME"),
  },
};