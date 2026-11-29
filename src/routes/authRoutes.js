const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { verificarToken, esAdministrador } = require("../middlewares/authMiddleware");

router.post("/login", authController.login);
router.get("/perfil", verificarToken, authController.perfil);
router.post("/registro", verificarToken, esAdministrador, authController.registrar);
router.get("/usuarios", verificarToken, esAdministrador, authController.listarUsuarios);
router.put("/usuarios/:idUsuario/rol", verificarToken, esAdministrador, authController.cambiarRol);
router.delete("/usuarios/:idUsuario", verificarToken, esAdministrador, authController.eliminarUsuario);

module.exports = router;