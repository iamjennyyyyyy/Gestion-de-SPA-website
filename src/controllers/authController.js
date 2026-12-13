const usuarioService = require("../services/usuarioService");

const fail = (res, code = 400) => (e) => res.status(code).json({ success: false, error: e.message });
const idParam = (req) => parseInt(req.params.idUsuario);

const authController = {
  async login(req, res) {
    try {
      const r = await usuarioService.login(req.body.username, req.body.contrasena);
      res.json({ success: true, ...r });
    } catch (e) { fail(res, 401)(e); }
  },

  async refresh(req, res) {
    try {
      res.json({ success: true, ...(await usuarioService.refrescar(req.body.refreshToken)) });
    } catch (e) { fail(res, 401)(e); }
  },

  async perfil(req, res) {
    try {
      res.json({ success: true, data: await usuarioService.obtenerUsuarioPorId(req.usuario.id) });
    } catch (e) { fail(res, 404)(e); }
  },

  async listarUsuarios(req, res) {
    try {
      const data = await usuarioService.listarUsuarios();
      res.json({ success: true, count: data.length, data });
    } catch (e) { fail(res, 500)(e); }
  },

  async crearUsuario(req, res) {
    try {
      const { username, contrasena, rol } = req.body;
      res.status(201).json({ success: true, data: await usuarioService.registrar(username, contrasena, rol) });
    } catch (e) { fail(res)(e); }
  },

  async cambiarRol(req, res) {
    try {
      res.json({ success: true, data: await usuarioService.cambiarRol(idParam(req), req.body.rol, req.usuario.id) });
    } catch (e) { fail(res)(e); }
  },

  async cambiarActivo(req, res) {
    try {
      res.json({ success: true, data: await usuarioService.cambiarActivo(idParam(req), req.body.activo, req.usuario.id) });
    } catch (e) { fail(res)(e); }
  },

  async restablecerPassword(req, res) {
    try {
      await usuarioService.restablecerPassword(idParam(req), req.body.contrasena);
      res.json({ success: true, message: "Contraseña restablecida" });
    } catch (e) { fail(res)(e); }
  },

  async miPassword(req, res) {
    try {
      await usuarioService.cambiarMiPassword(req.usuario.id, req.body.actual, req.body.nueva);
      res.json({ success: true, message: "Contraseña actualizada" });
    } catch (e) { fail(res)(e); }
  },
};

module.exports = authController;