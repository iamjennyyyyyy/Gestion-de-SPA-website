const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../config/env");
const usuarioRepository = require("../repositories/usuarioRepository");

const noAuth = (res, error) => res.status(401).json({ success: false, error });

const verificarToken = async (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return noAuth(res, "Token no proporcionado");

  let decoded;
  try {
    decoded = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return noAuth(res, "Token inválido o expirado");
  }
  if (decoded.typ !== "access") return noAuth(res, "Token inválido o expirado");

  const u = await usuarioRepository.buscarPorId(decoded.id);
  if (!u || !u.activo) return noAuth(res, "Sesión inválida");
  req.usuario = { id: u.idusuario, username: u.username, rol: u.rol, exp: decoded.exp };
  next();
};

const esAdministrador = (req, res, next) => {
  if (req.usuario.rol !== "administrador") {
    return res
      .status(403)
      .json({
        success: false,
        error: "Acceso denegado. Se requiere rol de administrador",
      });
  }
  next();
};

const esDependiente = (req, res, next) => {
  if (req.usuario.rol !== "dependiente") {
    return res
      .status(403)
      .json({
        success: false,
        error: "Acceso denegado. Se requiere rol de dependiente",
      });
  }
  next();
};

const soloAdminEscritura = (req, res, next) =>
  req.method === "GET" ? next() : esAdministrador(req, res, next);

module.exports = {
  verificarToken,
  esAdministrador,
  esDependiente,
  soloAdminEscritura,
};


