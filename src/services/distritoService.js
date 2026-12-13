const distritoRepository = require("../repositories/distritoRepository");
const empleadoRepository = require("../repositories/empleadoRepository");
const Distrito = require("../models/Distrito");

const distritoService = {
  async listarDistritos(inc = false) { return await distritoRepository.listarTodos(inc); },

  async obtenerDistritoPorId(id) {
    const distrito = await distritoRepository.buscarPorId(id);
    if (!distrito) throw new Error("Distrito no encontrado");
    return distrito;
  },

  async crearDistrito(datos) {
    const distrito = new Distrito(datos);
    distrito.validar();
    if (await distritoRepository.buscarPorNombre(distrito.nombre))
      throw new Error("Ya existe un distrito con ese nombre");
    return await distritoRepository.crear(datos);
  },

  async actualizarDistrito(id, datos) {
    const existente = await distritoRepository.buscarPorId(id);
    if (!existente) throw new Error("Distrito no encontrado");
    if (
      datos.nombre &&
      datos.nombre !== existente.nombre &&
      (await distritoRepository.buscarPorNombre(datos.nombre))
    ) {
      throw new Error("Ya existe un distrito con ese nombre");
    }
    Distrito.validarActualizacion(datos);
    return await distritoRepository.actualizar(id, datos);
  },

  async eliminarDistrito(id, migrarA) {
  if (!(await distritoRepository.buscarPorId(id))) throw new Error("Distrito no encontrado");
  if (migrarA) {
    const d = await distritoRepository.buscarPorId(migrarA);
    if (migrarA === id || !d || !d.activo) throw new Error("Distrito de destino no válido");
  }
  await distritoRepository.eliminar(id, migrarA);
},
  async obtenerEmpleadosPorDistrito(id) {
    const distrito = await distritoRepository.buscarPorId(id);
    if (!distrito) throw new Error("Distrito no encontrado");
    return await distritoRepository.buscarEmpleadosPorDistrito(id);
  },

  async moverEmpleados(origenId, destinoId) {
    const origen = await distritoRepository.buscarPorId(origenId);
    if (!origen) throw new Error("Distrito de origen no encontrado");
    const destino = await distritoRepository.buscarPorId(destinoId);
    if (!destino) throw new Error("Distrito de destino no encontrado");
    return await distritoRepository.reasignarEmpleados(origenId, destinoId);
  },
};

module.exports = distritoService;
