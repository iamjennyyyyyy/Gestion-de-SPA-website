require("./config/env"); // primero: carga .env y valida
const express = require("express");
const path = require("path");
const fs = require("fs");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const eventRoutes = require("./routes/eventRoutes");
const { notifyOnWrite } = require("./events");
const { PORT, isProd } = require("./config/env");

const areaRoutes = require("./routes/areaRoutes");
const categoriaRoutes = require("./routes/categoriaRoutes");
const clienteRoutes = require("./routes/clienteRoutes");
const empleadoRoutes = require("./routes/empleadoRoutes");
const distritoRoutes = require("./routes/distritoRoutes");
const materialRoutes = require("./routes/materialRoutes");
const paqueteRoutes = require("./routes/paqueteRoutes");
const tratamientoRoutes = require("./routes/tratamientoRoutes");
const paqueteVendidoRoutes = require("./routes/paqueteVendidoRoutes");
const citaRoutes = require("./routes/citaRoutes");
const authRoutes = require("./routes/authRoutes");
const reporteRoutes = require("./routes/reporteRoutes");
const {
  verificarToken,
  esAdministrador,
  soloAdminEscritura,
} = require("./middlewares/authMiddleware");

require("./jobs/refreshMaterializedViews");
require("./jobs/cancelarCitasVencidas");

const app = express();
const restaurarRoutes = require("./routes/restaurarRoutes");


app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        // Si no, un acceso por http (red local) intenta subir los recursos a https y falla
        "upgrade-insecure-requests": null,
      },
    },
  }),
);
app.use(express.json());

if (!isProd) {
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
  });
}

// ---------- Front (build de Vite) ----------
const DIST = path.join(__dirname, "..", "frontend", "dist");
const INDEX = path.join(DIST, "index.html");
if (!fs.existsSync(INDEX)) console.warn("Falta frontend/dist. Ejecuta: npm run build");

// Archivos con hash en el nombre: cache de 1 año. Si falta uno, 404 (nunca el HTML)
app.use("/assets", express.static(path.join(DIST, "assets"), { maxAge: "1y", immutable: true }));
app.use("/assets", (req, res) => res.status(404).end());
app.use(express.static(DIST, { index: false }));

// ---------- API ----------
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true, // solo cuentan los intentos fallidos
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, error: "Demasiados intentos. Espera 15 minutos." },
});
app.use("/api/auth/login", loginLimiter);
app.use("/api", notifyOnWrite);
app.use("/api/auth", authRoutes);
app.use("/api/areas", verificarToken, esAdministrador, areaRoutes);
app.use("/api/categorias", verificarToken, esAdministrador, categoriaRoutes);
app.use("/api/distritos", verificarToken, esAdministrador, distritoRoutes);
app.use("/api/empleados", verificarToken, esAdministrador, empleadoRoutes);
app.use("/api/materiales", verificarToken, soloAdminEscritura, materialRoutes);
app.use("/api/paquetes", verificarToken, soloAdminEscritura, paqueteRoutes);
app.use("/api/tratamientos", verificarToken, soloAdminEscritura, tratamientoRoutes);
app.use("/api/clientes", verificarToken, clienteRoutes);
app.use("/api/paquetes-vendidos", verificarToken, paqueteVendidoRoutes);
app.use("/api/citas", verificarToken, citaRoutes);
app.use("/api/reportes", verificarToken, reporteRoutes);
app.use("/api/restaurar", verificarToken, esAdministrador, restaurarRoutes);
app.use("/api/events", verificarToken, eventRoutes);

app.use("/api", (req, res) =>
  res.status(404).json({ success: false, error: "Ruta no encontrada" }),
);

// ---------- Fallback del SPA: /admin/clientes con F5 debe devolver index.html ----------
app.use((req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  res.set("Cache-Control", "no-cache");
  res.sendFile(INDEX, (err) => err && next(err));
});

app.use((err, req, res, next) => {
  console.error("ERROR:", err);
  res.status(500).json({ success: false, error: "Error interno del servidor" });
});

app.listen(PORT, () => console.log(`Servidor en http://localhost:${PORT}`));