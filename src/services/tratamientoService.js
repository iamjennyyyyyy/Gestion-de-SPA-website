const tratamientoRepository = require("../repositories/tratamientoRepository");
const categoriaRepository = require("../repositories/categoriaRepository");
const materialRepository = require("../repositories/materialRepository");
const materialesPorTratamientoRepository = require("../repositories/materialesPorTratamiento");
const empleadoRepository = require("../repositories/empleadoRepository");
const { MaterialTratamiento } = require("../models/Relaciones");
const Tratamiento = require("../models/Tratamiento");
const areaRepository = require("../repositories/areaRepository");
const citaRepository = require("../repositories/citaRepository");

const tratamientoService = {
  async listarTratamientos(inc = false) { return await tratamientoRepository.listarTodos(inc); },

  async obtenerTratamientoPorId(id) {
    const tratamiento = await tratamientoRepository.buscarPorId(id);
    if (!tratamiento) throw new Error("Tratamiento no encontrado");
    return tratamiento;
  },

  async obtenerMaterialesPorTratamiento(idTratamiento) {
    const tratamiento = await tratamientoRepository.buscarPorId(idTratamiento);
    if (!tratamiento) throw new Error("Tratamiento no encontrado");
    return await materialesPorTratamientoRepository.buscarMaterialesPorTratamiento(
      idTratamiento,
    );
  },

  async obtenerTratamientosPorMaterial(idMaterial) {
    const material = await materialRepository.buscarPorId(idMaterial);
    if (!material) throw new Error("Material no encontrado");
    return await materialesPorTratamientoRepository.buscarTratamientosPorMaterial(
      idMaterial,
    );
  },

  async asignarMaterialATratamiento(idTratamiento, idMaterial, cantidad) {
    const relacion = new MaterialTratamiento({
      idtratamiento: idTratamiento,
      idmaterial: idMaterial,
      cantidad,
    });
    relacion.validar();
    const tratamiento = await tratamientoRepository.buscarPorId(idTratamiento);
    const material = await materialRepository.buscarPorId(idMaterial);
    if (!tratamiento) throw new Error("Tratamiento no encontrado");
    if (!material) throw new Error("Material no encontrado");
    const existeRelacion =
      await materialesPorTratamientoRepository.existeRelacion(
        idMaterial,
        idTratamiento,
      );
    if (existeRelacion)
      throw new Error("Este material ya está asignado a este tratamiento");
    return await materialesPorTratamientoRepository.asignarMaterialATratamiento(
      idTratamiento,
      idMaterial,
      cantidad,
    );
  },

  async desasignarMaterialDeTratamiento(idTratamiento, idMaterial) {
    const tratamiento = await tratamientoRepository.buscarPorId(idTratamiento);
    const material = await materialRepository.buscarPorId(idMaterial);
    if (!tratamiento) throw new Error("Tratamiento no encontrado");
    if (!material) throw new Error("Material no encontrado");
    const existeRelacion =
      await materialesPorTratamientoRepository.existeRelacion(
        idMaterial,
        idTratamiento,
      );
    if (!existeRelacion)
      throw new Error(
        "El material no se encuentra asignado a este tratamiento",
      );
    return await materialesPorTratamientoRepository.desasignarMaterialAUnTratamiento(
      idMaterial,
      idTratamiento,
    );
  },

  async actualizarCantidadMaterial(idTratamiento, idMaterial, cantidad) {
    MaterialTratamiento.validarActualizacion({ cantidad });
    const tratamiento = await tratamientoRepository.buscarPorId(idTratamiento);
    const material = await materialRepository.buscarPorId(idMaterial);
    if (!tratamiento) throw new Error("Tratamiento no encontrado");
    if (!material) throw new Error("Material no encontrado");
    const existeRelacion =
      await materialesPorTratamientoRepository.existeRelacion(
        idMaterial,
        idTratamiento,
      );
    if (!existeRelacion)
      throw new Error(
        "El material no se encuentra asignado a este tratamiento",
      );
    return await materialesPorTratamientoRepository.actualizarCantidadMaterial(
      idMaterial,
      idTratamiento,
      cantidad,
    );
  },

  async obtenerEmpleadosFijosPorTratamiento(idTratamiento) {
    const tratamiento = await tratamientoRepository.buscarPorId(idTratamiento);
    if (!tratamiento) throw new Error("Tratamiento no encontrado");
    return await tratamientoRepository.buscarEmpleadosPorTratamiento(
      idTratamiento,
    );
  },

  async obtenerTratamientosPorEmpleadoFijo(idEmpleado) {
    const empleado = await empleadoRepository.buscarPorId(idEmpleado);
    if (!empleado) throw new Error("Empleado no encontrado");
    return await tratamientoRepository.buscarTratamientosPorEmpleadoAsignado(
      idEmpleado,
    );
  },

  async asignarEmpleadoFijoATratamiento(idEmpleado, idTratamiento) {
    const empleado = await empleadoRepository.buscarPorId(idEmpleado);
    if (!empleado) throw new Error("Empleado no encontrado");
    const tratamiento = await tratamientoRepository.buscarPorId(idTratamiento);
    if (!tratamiento || !tratamiento.activo) throw new Error("Tratamiento no encontrado");
    const existeRelacion = await tratamientoRepository.existeRelacion(idEmpleado, idTratamiento);
    if (existeRelacion)
      throw new Error("Este empleado ya está asignado a este tratamiento");
    try {
      return await tratamientoRepository.asignarEmpleadoAUnTratamiento(idEmpleado, idTratamiento);
    } catch (e) {
      if (e.code === "23505") throw new Error("Este empleado ya está asignado a este tratamiento");
      throw e;
    }
  },

   async desasignarEmpleadoFijoDeTratamiento(idEmpleado, idTratamiento) {
    const empleado = await empleadoRepository.buscarPorId(idEmpleado);
    const tratamiento = await tratamientoRepository.buscarPorId(idTratamiento);
    if (!empleado) throw new Error("Empleado no encontrado");
    if (!tratamiento) throw new Error("Tratamiento no encontrado");
    const existeRelacion = await tratamientoRepository.existeRelacion(idEmpleado, idTratamiento);
    if (!existeRelacion)
      throw new Error("Este empleado no está asignado a este tratamiento");
    return await tratamientoRepository.desasignarEmpleadoDeUnTratamiento(idEmpleado, idTratamiento);
  },

  async crearTratamiento(datos) {
    const categoria = await categoriaRepository.buscarPorId(datos.idcategoria);
    if (!categoria) throw new Error("La categoría no existe");
    const tratamiento = new Tratamiento(datos);
    tratamiento.validar();
    if (await tratamientoRepository.buscarPorNombre(tratamiento.nombre))
      throw new Error("Ya existe un tratamiento con ese nombre");
    return await tratamientoRepository.crear(datos);
  },

  async actualizarTratamiento(id, datos) {
    const existente = await tratamientoRepository.buscarPorId(id);
    if (!existente) throw new Error("Tratamiento no encontrado");
    if (
      datos.nombre &&
      datos.nombre !== existente.nombre &&
      (await tratamientoRepository.buscarPorNombre(datos.nombre))
    ) {
      throw new Error("Ya existe un tratamiento con ese nombre");
    }
    if (datos.idcategoria && !(await categoriaRepository.buscarPorId(datos.idcategoria)))
  throw new Error("La categoría no existe");
    Tratamiento.validarActualizacion(datos);
    return await tratamientoRepository.actualizar(id, datos);
  },

  async eliminarTratamiento(id) {
  if (!(await tratamientoRepository.buscarPorId(id))) throw new Error("Tratamiento no encontrado");
  if ((await citaRepository.contarPendientesPorTratamiento(id)) > 0)
    throw new Error("Tiene citas pendientes: realízalas o cancélalas antes de eliminarlo");
  await tratamientoRepository.eliminar(id);
},
    async obtenerEmpleadosDisponibles(idTratamiento, { fecha, hora, excluir } = {}) {
    const t = await tratamientoRepository.buscarPorId(idTratamiento);
    if (!t || !t.activo) throw new Error("Tratamiento no encontrado");

    const fijos = await tratamientoRepository.buscarEmpleadosPorTratamiento(idTratamiento);
    const area = await tratamientoRepository.buscarAreaPorTratamiento(idTratamiento);
    const sup = area ? await areaRepository.buscarEmpleadosSuplentesPorArea(area.idarea) : [];
    const suplentes = sup.filter((s) => !fijos.some((f) => f.idempleado === s.idempleado));

    if (!fecha || !hora) return { fijos, suplentes };
    const todos = [...fijos, ...suplentes];
    const ocup = todos.length
      ? await tratamientoRepository.ocupacion(todos.map((e) => e.idempleado), fecha, hora, t.duracion, excluir)
      : [];
    const mapa = new Map(ocup.map((o) => [o.idempleado, o]));
    const marcar = (e) => {
      const o = mapa.get(e.idempleado);
      return { ...e, ocupado: o ? { desde: String(o.desde).slice(0, 5), hasta: String(o.hasta).slice(0, 5) } : null };
    };
    return { fijos: fijos.map(marcar), suplentes: suplentes.map(marcar) };
  },

  async empleadoPuedeAtender(idEmpleado, idTratamiento) {
  const { fijos, suplentes } = await this.obtenerEmpleadosDisponibles(idTratamiento);
  return [...fijos, ...suplentes].some((e) => e.idempleado === Number(idEmpleado));
},


  
};

module.exports = tratamientoService;
