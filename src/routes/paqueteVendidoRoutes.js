const express = require("express");
const router = express.Router();
const paqueteVendidoController = require("../controllers/paqueteVendidoController");
const { esAdministrador } = require("../middlewares/authMiddleware");

router.get("/", paqueteVendidoController.listarTodos);
router.get("/filtros/precio", paqueteVendidoController.buscarPorIntervaloPrecio);
router.get("/filtros/duracion", paqueteVendidoController.buscarPorDuracionTotal);
router.get("/filtros/fecha-inicio", paqueteVendidoController.buscarPorFechaInicio);
router.get("/filtros/fecha-compra", paqueteVendidoController.buscarPorFechaCompra);
router.get("/filtros/fecha-fin", paqueteVendidoController.buscarPorFechaFin);
router.get("/filtros/intervalo-inicio", paqueteVendidoController.buscarPorIntervaloFechasInicio);
router.get("/filtros/intervalo-fin", paqueteVendidoController.buscarPorIntervaloFechasFin);
router.get("/filtros/intervalo-compra", paqueteVendidoController.buscarPorIntervaloFechasCompra);
router.post("/vender", paqueteVendidoController.vender);
router.get("/:idPaquete", paqueteVendidoController.obtenerPorId);
router.post("/", esAdministrador, paqueteVendidoController.crear);
router.put("/:idPaquete", esAdministrador, paqueteVendidoController.actualizar);
router.delete("/:idPaquete", esAdministrador, paqueteVendidoController.eliminar);
router.post("/:idPaquete/cancelar-citas", paqueteVendidoController.cancelarCitas);

module.exports = router;