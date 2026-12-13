const jwt = require("jsonwebtoken");
const usuarioRepository = require("../repositories/usuarioRepository");
const Usuario = require("../models/Usuario");
const { JWT_SECRET } = require("../config/env");

const ACCESS_TTL = "5m";
const REFRESH_TTL = "8h";
const firmar = (u, typ, expiresIn) =>
  jwt.sign({ id: u.idusuario, username: u.username, rol: u.rol, typ }, JWT_SECRET, { expiresIn, algorithm: "HS256" });
const ROLES = ["dependiente", "administrador"];

const validarPassword = (p) => {
  if (typeof p !== "string" || p.length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres");
  if (p.length > 72) throw new Error("La contraseña no puede superar los 72 caracteres");
};
const validarRol = (rol) => {
  if (!ROLES.includes(rol)) throw new Error("Rol no válido");
};
const hashear = async (plana) => {
  const u = new Usuario();
  await u.encriptarContrasena(plana);
  return { contrasena: u.contrasena, salt: u.salt };
};

const usuarioService = {
  async listarUsuarios() {
    return await usuarioRepository.listarTodos();
  },

  async obtenerUsuarioPorId(id) {
    const usuario = await usuarioRepository.buscarPorId(id);
    if (!usuario) throw new Error("Usuario no encontrado");
    return usuario;
  },

  async registrar(username, contrasena, rol = "dependiente") {
    username = String(username ?? "").trim();
    if (!/^[A-Za-z0-9._-]{3,50}$/.test(username))
      throw new Error("El usuario debe tener entre 3 y 50 caracteres: letras, números, punto, guion o guion bajo");
    validarPassword(contrasena);
    validarRol(rol);
    if (await usuarioRepository.buscarPorUsername(username)) throw new Error("El nombre de usuario ya existe");
    const hash = await hashear(contrasena);
    try {
      return await usuarioRepository.crear({ username, rol, ...hash });
    } catch (e) {
      if (e.code === "23505") throw new Error("El nombre de usuario ya existe");
      throw e;
    }
  },

  async login(username, contrasena) {
    const generico = "Usuario o contraseña incorrectos";
    const db = await usuarioRepository.buscarPorUsername(String(username ?? "").trim());
    if (!db || !db.activo) throw new Error(generico);
    const valido = await new Usuario(db).validarContrasena(String(contrasena ?? ""));
    if (!valido) throw new Error(generico);

    const token = jwt.sign(
      { id: db.idusuario, username: db.username, rol: db.rol },
      JWT_SECRET,
      { expiresIn: "8h", algorithm: "HS256" },
    );
    return {
      token: firmar(db, "access", ACCESS_TTL),
      refreshToken: firmar(db, "refresh", REFRESH_TTL),
      usuario: { id: db.idusuario, username: db.username, rol: db.rol },
    };
  },

  async refrescar(refreshToken) {
    const invalida = new Error("Sesión expirada");
    let d;
    try {
      d = jwt.verify(String(refreshToken ?? ""), JWT_SECRET, { algorithms: ["HS256"] });
    } catch { throw invalida; }
    if (d.typ !== "refresh") throw invalida;
    const u = await usuarioRepository.buscarPorId(d.id);
    if (!u || !u.activo) throw invalida;
    return { token: firmar(u, "access", ACCESS_TTL) };
  },

  async cambiarRol(id, nuevoRol, actorId) {
    validarRol(nuevoRol);
    if (id === actorId) throw new Error("No puedes cambiar tu propio rol");
    return await usuarioRepository.cambiarProtegido(id, { rol: nuevoRol });
  },

  async cambiarActivo(id, activo, actorId) {
    if (typeof activo !== "boolean") throw new Error("Valor no válido");
    if (id === actorId && !activo) throw new Error("No puedes desactivar tu propia cuenta");
    return await usuarioRepository.cambiarProtegido(id, { activo });
  },

  async restablecerPassword(id, nueva) {
    if (!(await usuarioRepository.buscarPorId(id))) throw new Error("Usuario no encontrado");
    validarPassword(nueva);
    const { contrasena, salt } = await hashear(nueva);
    await usuarioRepository.actualizarPassword(id, contrasena, salt);
  },

  async cambiarMiPassword(id, actual, nueva) {
    const u = await usuarioRepository.buscarConCredenciales(id);
    if (!u) throw new Error("Usuario no encontrado");
    if (!(await new Usuario(u).validarContrasena(String(actual ?? "")))) throw new Error("La contraseña actual es incorrecta");
    validarPassword(nueva);
    if (nueva === actual) throw new Error("La nueva contraseña debe ser distinta de la actual");
    const { contrasena, salt } = await hashear(nueva);
    await usuarioRepository.actualizarPassword(id, contrasena, salt);
  },
};

module.exports = usuarioService;