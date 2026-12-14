const clienteRepository = require("../repositories/clienteRepository");
const Cliente = require("../models/Cliente");
const duplicado = (e) => {
  if (e.code !== "23505") return e;
  return new Error(e.detail?.includes("(email)")
    ? "Ya existe un cliente con ese email"
    : "Ya existe un cliente con ese CI");
};

const clienteService = {
  async listarClientes(inc = false) { return await clienteRepository.listarTodos(inc); },

  async listarClientesPaginado(opts) {
    return await clienteRepository.listarPaginado(opts);
  },

  async buscarClientes(q) {
    return await clienteRepository.buscarPorQuery(q);
  },

  async obtenerClientePorId(id) {
    const cliente = await clienteRepository.buscarPorId(id);
    if (!cliente) throw new Error("Cliente no encontrado");
    return cliente;
  },

  async obtenerClientePorDNI(dni) {
    const cliente = await clienteRepository.buscarPorDNI(dni);
    if (!cliente) throw new Error("Cliente no encontrado");
    return cliente;
  },

  

// dentro del objeto clienteService:
async crearCliente(datos) {
  const cliente = new Cliente(datos);
  cliente.validar(); // normaliza nombre, ci y teléfono
  if (await clienteRepository.buscarPorDNI(cliente.ci))
    throw new Error("Ya existe un cliente con ese CI");
  try {
    return await clienteRepository.crear({
      nombre: cliente.nombre,
      ci: cliente.ci,
      telefono: cliente.telefono || undefined,
      email: cliente.email || undefined,
    });
  } catch (e) { throw duplicado(e); }
},

async actualizarCliente(id, datos) {
  const existente = await clienteRepository.buscarPorId(id);
  if (!existente) throw new Error("Cliente no encontrado");
  Cliente.validarActualizacion(datos); // normaliza `datos`
  if (datos.ci && datos.ci !== existente.ci && (await clienteRepository.buscarPorDNI(datos.ci)))
    throw new Error("Ya existe un cliente con ese CI");
  try {
    return await clienteRepository.actualizar(id, datos);
  } catch (e) { throw duplicado(e); }
},

  async eliminarCliente(id) {
    const cliente = await clienteRepository.buscarPorId(id);
    if (!cliente) throw new Error("Cliente no encontrado");
    try {
      await clienteRepository.eliminar(id);
    } catch (e) {
      if (e.code === "23503")
        throw new Error(
          "No se puede eliminar: el cliente tiene citas o ventas asociadas",
        );
      throw e;
    }
  },
};

module.exports = clienteService;
