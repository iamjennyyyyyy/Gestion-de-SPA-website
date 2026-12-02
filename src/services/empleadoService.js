const empleadoRepository = require("../repositories/empleadoRepository");
const distritoRepository = require("../repositories/distritoRepository");
const Empleado = require("../models/Empleado");

const empleadoService = {
  async listarEmpleados(inc = false) { return await empleadoRepository.listarTodos(inc); },

  async obtenerEmpleadoPorId(id) {
    const empleado = await empleadoRepository.buscarPorId(id);
    if (!empleado) throw new Error("Empleado no encontrado");
    return empleado;
  },

  async obtenerEmpleadoPorDNI(dni) {
    const empleado = await empleadoRepository.buscarPorDNI(dni);
    if (!empleado) throw new Error("Empleado no encontrado");
    return empleado;
  },

 async crearEmpleado(datos) {
  const e = new Empleado(datos);
  e.validar(); // normaliza nombre, dni y teléfono
  if (await empleadoRepository.buscarPorDNI(e.dni)) throw new Error("Ya existe un empleado con ese DNI");
  if (!(await distritoRepository.buscarPorId(e.iddistrito))) throw new Error("El distrito no existe");
  return await empleadoRepository.crear({
    nombre: e.nombre, dni: e.dni, telefono: e.telefono,
    especialidad: e.especialidad.trim(), direccion: e.direccion.trim(),
    horastrabajo: e.horastrabajo, iddistrito: e.iddistrito, esfijo: e.esfijo,
  });
},

async actualizarEmpleado(id, datos) {
  const existente = await empleadoRepository.buscarPorId(id);
  if (!existente) throw new Error("Empleado no encontrado");
  Empleado.validarActualizacion(datos);
  if (datos.dni && datos.dni !== existente.dni && (await empleadoRepository.buscarPorDNI(datos.dni)))
    throw new Error("Ya existe un empleado con ese DNI");
  if (datos.iddistrito && !(await distritoRepository.buscarPorId(datos.iddistrito)))
    throw new Error("El distrito no existe");
  const actualizado = await empleadoRepository.actualizar(id, datos);
  // Un empleado que deja de ser fijo no puede seguir siendo "fijo" de tratamientos
  if (datos.esfijo === false && existente.esfijo)
    await empleadoRepository.eliminarDeTratamientosFijos(id);
  return actualizado;
},

async eliminarEmpleado(id) {
  const empleado = await empleadoRepository.buscarPorId(id);
  if (!empleado) throw new Error("Empleado no encontrado");
  try {
    await empleadoRepository.eliminarConAsignaciones(id);
  } catch (e) {
    if (e.code === "23503") throw new Error("No se puede eliminar: el empleado tiene citas registradas");
    throw e;
  }
},
  async cambiarEsFijo(id) {
    const empleado = await empleadoRepository.buscarPorId(id);
    if (!empleado) throw new Error("Empleado no encontrado");

    const nuevoValor = !empleado.esfijo;

    // Si se está desmarcando como fijo (nuevoValor === false),
    // eliminar todos los registros de empleadofijo
    if (nuevoValor === false) {
      await empleadoRepository.eliminarDeTratamientosFijos(id);
    }

    return await empleadoRepository.cambiarEsFijo(id, nuevoValor);
  },
};

module.exports = empleadoService;
