const express = require("express");
const router = express.Router();
const reporteController = require("../controllers/reporteController");
const { esAdministrador } = require("../middlewares/authMiddleware");

// Dependiente y admin
router.get("/top-tratamientos", reporteController.obtenerTop3Tratamientos);
router.get("/empleados-por-cliente/:idCliente", reporteController.obtenerEmpleadosPorCliente);
router.get("/servicios-cliente/:idCliente", reporteController.buscarServiciosPorClientePorIntervalo);

// Solo admin
router.get("/ingresos", esAdministrador, reporteController.generarIngresosPorMes);
router.get("/ingresos-mensuales", esAdministrador, reporteController.ingresosMensuales);
router.get("/discrepancias/resumen/:anio/:mes", esAdministrador, reporteController.obtenerReporteResumenPorTratamiento);
router.get("/discrepancias/:anio/:mes", esAdministrador, reporteController.obtenerReporteDiscrepanciasCompleto);

module.exports = router;