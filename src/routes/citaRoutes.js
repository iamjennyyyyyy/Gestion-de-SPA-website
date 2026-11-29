const express = require("express");
const router = express.Router();
const citaController = require("../controllers/citaController");
const { esAdministrador } = require("../middlewares/authMiddleware");

router.get("/", citaController.listarTodos);
router.get("/cliente/:idCliente", citaController.obtenerPorCliente);
router.get("/empleado/:idEmpleado", citaController.obtenerPorEmpleado);
router.get("/tratamiento/:idTratamiento", citaController.obtenerPorTratamiento);
router.get("/paquete/:idPaquete", citaController.obtenerPorPaquete);
router.get("/paquete-vendido/:idPaqueteVendido", citaController.obtenerCitasPorPaqueteVendido);
router.get("/fecha", citaController.obtenerPorFecha);
router.get("/estado", citaController.obtenerPorEstado);
router.get("/intervalo/fechas", citaController.obtenerPorIntervaloFechas);
router.get("/intervalo/precio", citaController.obtenerPorIntervaloPrecio);
router.get("/material/:idMaterial", citaController.obtenerCitasPorMaterial);
router.get("/:idCita", citaController.obtenerPorId);
router.get("/:idCita/materiales", citaController.obtenerMaterialesPorCita);
router.post("/", citaController.crear);
router.post("/:idCita/realizar", citaController.realizar);
router.post("/:idCita/materiales/:idMaterial", esAdministrador, citaController.asignarMaterialACita);
router.delete("/:idCita/materiales/:idMaterial", esAdministrador, citaController.desasignarMaterialACita);
router.put("/:idCita", citaController.modificar);
router.delete("/:idCita", esAdministrador, citaController.eliminar);

module.exports = router;