const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { verificarToken, esAdministrador } = require("../middlewares/authMiddleware");

router.post("/login", authController.login);
router.get("/perfil", verificarToken, authController.perfil);
router.put("/mi-password", verificarToken, authController.miPassword);

router.get("/usuarios", verificarToken, esAdministrador, authController.listarUsuarios);
router.post("/refresh", authController.refresh);
router.post("/usuarios", verificarToken, esAdministrador, authController.crearUsuario);
router.put("/usuarios/:idUsuario/rol", verificarToken, esAdministrador, authController.cambiarRol);
router.put("/usuarios/:idUsuario/activo", verificarToken, esAdministrador, authController.cambiarActivo);
router.put("/usuarios/:idUsuario/password", verificarToken, esAdministrador, authController.restablecerPassword);

module.exports = router;