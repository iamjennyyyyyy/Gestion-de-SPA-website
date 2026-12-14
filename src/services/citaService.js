const citaRepository = require("../repositories/citaRepository");
const clienteRepository = require("../repositories/clienteRepository");
const tratamientoRepository = require("../repositories/tratamientoRepository");
const empleadoRepository = require("../repositories/empleadoRepository");
const paqueteVendidoRepository = require("../repositories/paqueteVendidoRepository");
const materialesPorCitaRepository = require("../repositories/materialesPorCita");
const materialRepository = require("../repositories/materialRepository");
const { MaterialCita } = require("../models/Relaciones");
const Cita = require("../models/Cita");
const tratamientoService = require("./tratamientoService");
const reporteService = require("./reporteService");
const { MAX_CANTIDAD } = require("../utils/limites");

const citaService = {
  async listarCitas({ desde, hasta } = {}) {
  const re = /^\d{4}-\d{2}-\d{2}$/;
  if ((desde && !re.test(desde)) || (hasta && !re.test(hasta)))
    throw new Error("Formato de fecha inválido. Use YYYY-MM-DD");
  return await citaRepository.listarTodos({ desde, hasta });
},

async listarCitasPaginado({ desde, hasta, estado, orden, limit, offset }) {
  const re = /^\d{4}-\d{2}-\d{2}$/;
  if ((desde && !re.test(desde)) || (hasta && !re.test(hasta)))
    throw new Error("Formato de fecha inválido. Use YYYY-MM-DD");
  if (estado && !["pendiente", "realizada", "cancelada"].includes(estado))
    throw new Error("Estado no válido");
  return await citaRepository.listarPaginado({
    desde, hasta, estado,
    orden: orden === "desc" ? "desc" : "asc",
    limit, offset,
  });
},

async crearCita(datos) {
  if (datos.idpaquetevendido)
    throw new Error("Las citas de paquete se crean desde la venta del paquete");
  const cita = new Cita({ ...datos, estado: "pendiente" });
  cita.validar();
  if (!(await clienteRepository.buscarPorId(cita.idcliente))) throw new Error("El cliente no existe");
  const tratamiento = await tratamientoRepository.buscarPorId(cita.idtratamiento);
  if (!tratamiento) throw new Error("El tratamiento no existe");
  Cita.validarHorario(cita.hora, tratamiento.duracion);
  if (!(await tratamientoService.empleadoPuedeAtender(cita.idempleado, cita.idtratamiento)))
    throw new Error("El empleado elegido no puede atender este tratamiento");
  // crearCita: sustituye el "return await citaRepository.crear({...})" final por:
  const creada = await citaRepository.crear({
    idcliente: cita.idcliente,
    idtratamiento: cita.idtratamiento,
    idempleado: cita.idempleado,
    fecha: cita.fecha,
    hora: cita.hora,
    observaciones: cita.observaciones || undefined,
    estado: "pendiente",
    precio: tratamiento.precio,
  });
  reporteService.refrescarTop3Diferido();
  return creada;
},

async actualizarCita(id, datos) {
  const existente = await citaRepository.buscarPorId(id);
  if (!existente) throw new Error("Cita no encontrada");
  if (existente.estado !== "pendiente")
    throw new Error(`No se puede modificar una cita ${existente.estado}`);
  if (datos.idpaquetevendido !== undefined)
    throw new Error("El paquete de una cita no se puede modificar");

  const PERMITIDOS = ["idcliente", "idtratamiento", "idempleado", "fecha", "hora", "observaciones", "estado"];
  const cambios = Object.fromEntries(Object.entries(datos).filter(([k]) => PERMITIDOS.includes(k)));

  if (cambios.estado !== undefined && cambios.estado !== "cancelada")
    throw new Error("Para realizar una cita usa la opción «Realizar»");
  if (existente.idpaquetevendido && (cambios.idcliente !== undefined || cambios.idtratamiento !== undefined))
    throw new Error("En una cita de paquete no se puede cambiar el cliente ni el tratamiento");
  if (Object.keys(cambios).length === 0) return existente;

  if (cambios.idcliente && cambios.idcliente !== existente.idcliente &&
      !(await clienteRepository.buscarPorId(cambios.idcliente)))
    throw new Error("El cliente no existe");

  if (cambios.idtratamiento !== undefined || cambios.idempleado !== undefined) {
    const idt = cambios.idtratamiento ?? existente.idtratamiento;
    const ide = cambios.idempleado ?? existente.idempleado;
    if (!(await tratamientoService.empleadoPuedeAtender(ide, idt)))
      throw new Error("El empleado elegido no puede atender este tratamiento");
  }

  // Si cambia fecha u hora, validamos el par completo (el que quedará guardado)
  if (cambios.fecha !== undefined || cambios.hora !== undefined) {
    cambios.fecha = cambios.fecha ?? existente.fecha;
    cambios.hora = String(cambios.hora ?? existente.hora).slice(0, 5);
  }
  if (cambios.hora !== undefined || cambios.idtratamiento !== undefined) {
  const t = await tratamientoRepository.buscarPorId(cambios.idtratamiento ?? existente.idtratamiento);
  Cita.validarHorario(String(cambios.hora ?? existente.hora).slice(0, 5), t.duracion);
}
  Cita.validarActualizacion(cambios);
  // actualizarCita: última línea
  const actualizada = await citaRepository.actualizar(id, cambios);
  reporteService.refrescarTop3Diferido();
  return actualizada;
},

async realizarCita(id, materiales = []) {
  const cita = await citaRepository.buscarPorId(id);
  if (!cita) throw new Error("Cita no encontrada");
  if (cita.estado !== "pendiente") throw new Error(`La cita está ${cita.estado}`);
  if (!Array.isArray(materiales)) throw new Error("Formato de materiales inválido");

  const vistos = new Set();
  const items = [];
  for (const m of materiales) {
    const idmaterial = Number(m.idmaterial);
    const cantidad = Number(m.cantidad);
    if (!Number.isInteger(idmaterial) || idmaterial <= 0) throw new Error("Material inválido");
    if (!Number.isInteger(cantidad) || cantidad < 0)
      throw new Error("Las cantidades deben ser números enteros no negativos");
    if (cantidad > MAX_CANTIDAD) throw new Error("La cantidad no es válida");
    if (vistos.has(idmaterial)) throw new Error("Hay materiales repetidos");
    vistos.add(idmaterial);
    if (cantidad > 0) items.push({ idmaterial, cantidad });
  }
  // realizarCita: dentro del try
  try {
    const realizada = await citaRepository.realizarConMateriales(id, items);
    reporteService.refrescarTop3Diferido();
    return realizada;
  } catch (e) {
    if (e.code === "23514") throw new Error("Stock insuficiente de alguno de los materiales");
    if (e.code === "23503") throw new Error("Alguno de los materiales no existe");
    if (e.code === "22003") throw new Error("La cantidad no es válida");
    throw e;
  }
},

  async obtenerCitaPorId(id) {
    const cita = await citaRepository.buscarPorId(id);
    if (!cita) throw new Error("Cita no encontrada");
    return cita;
  },

  async obtenerCitasPorCliente(idCliente) {
    const cliente = await clienteRepository.buscarPorId(idCliente);
    if (!cliente) throw new Error("Cliente no encontrado");
    return await citaRepository.buscarPorCliente(idCliente);
  },

  async obtenerCitasPorEmpleado(idEmpleado) {
    const empleado = await empleadoRepository.buscarPorId(idEmpleado);
    if (!empleado) throw new Error("Empleado no encontrado");
    return await citaRepository.buscarPorEmpleado(idEmpleado);
  },

  async obtenerCitasPorFecha(fecha) {
    if (!fecha) throw new Error("La fecha es obligatoria");
    return await citaRepository.buscarPorFecha(fecha);
  },

  async obtenerCitasPorTratamiento(idTratamiento) {
    const tratamiento = await tratamientoRepository.buscarPorId(idTratamiento);
    if (!tratamiento) throw new Error("Tratamiento no encontrado");
    return await citaRepository.buscarPorTratamiento(idTratamiento);
  },

  async obtenerCitasPorPaquete(idPaquete) {
    const paquete = await paqueteVendidoRepository.buscarPorId(idPaquete);
    if (!paquete) throw new Error("Paquete no encontrado");
    return await citaRepository.buscarPorPaquete(idPaquete);
  },

  async obtenerPaqueteVendidoPorCita(idCita) {
    const cita = await citaRepository.buscarPorId(idCita);
    if (!cita) throw new Error("Cita no encontrada");
    if (!cita.idpaquetevendido)
      throw new Error("Esta cita no está asociada a ningún paquete vendido");
    return await paqueteVendidoRepository.buscarPorId(cita.idpaquetevendido);
  },

  async obtenerCitasPorEstado(estado) {
    if (!estado) throw new Error("El estado es obligatorio");
    return await citaRepository.buscarPorEstado(estado);
  },

  async obtenerCitasPorIntervaloFechas(fecha1, fecha2) {
    if (!fecha1 || !fecha2) throw new Error("Las fechas son obligatorias");
    return await citaRepository.buscarPorIntervaloFechas(fecha1, fecha2);
  },

  async obtenerCitasPorIntervaloPrecio(precioMin, precioMax) {
    if (!precioMin || !precioMax)
      throw new Error("Los precios son obligatorios");
    return await citaRepository.buscarPorIntervaloPrecio(precioMin, precioMax);
  },

  async obtenerMaterialesPorCita(idCita) {
    const cita = await citaRepository.buscarPorId(idCita);
    if (!cita) throw new Error("Cita no encontrada");
    return await materialesPorCitaRepository.buscarMaterialesPorCita(idCita);
  },

  async obtenerCitasPorMaterial(idMaterial) {
    const material = await materialRepository.buscarPorId(idMaterial);
    if (!material) throw new Error("Material no encontrado");
    return await materialesPorCitaRepository.buscarCitasPorMaterial(idMaterial);
  },

  async asignarMaterialACita(idcita, idmaterial, cantidad) {
    console.log("=== SERVICE DEBUG ===");
    console.log("idCita:", idcita);
    console.log("idMaterial:", idmaterial);
    console.log("cantidad:", cantidad);

    const relacion = new MaterialCita({
      idcita,
      idmaterial,
      cantidadutilizada: cantidad,
    });
    console.log("MaterialCita creado:", relacion);
    relacion.validar();
    const cita = await citaRepository.buscarPorId(idcita);
    const material = await materialRepository.buscarPorId(idmaterial);
    if (!cita) throw new Error("Cita no encontrada");
    if (!material) throw new Error("Material no encontrado");
    const existeRelacion = await materialesPorCitaRepository.existeRelacion(
      idcita,
      idmaterial,
    );
    if (existeRelacion)
      throw new Error("Este material ya está asignado a esta cita");
    return await materialesPorCitaRepository.asignarMaterialACita(
      idcita,
      idmaterial,
      cantidad,
    );
  },

  async desasignarMaterialDeCita(idCita, idMaterial) {
    const cita = await citaRepository.buscarPorId(idCita);
    const material = await materialRepository.buscarPorId(idMaterial);
    if (!cita) throw new Error("Cita no encontrada");
    if (!material) throw new Error("Material no encontrado");
    const existeRelacion = await materialesPorCitaRepository.existeRelacion(
      idCita,
      idMaterial,
    );
    if (!existeRelacion)
      throw new Error("El material no se encuentra asignado a esta cita");
    return await materialesPorCitaRepository.desasignarMaterialDeCita(
      idMaterial,
      idCita,
    );
  },

  async actualizarCantidadMaterial(idCita, idMaterial, cantidad) {
    const cita = await citaRepository.buscarPorId(idCita);
    const material = await materialRepository.buscarPorId(idMaterial);
    if (!cita) throw new Error("Cita no encontrada");
    if (!material) throw new Error("Material no encontrado");
    const existeRelacion = await materialesPorCitaRepository.existeRelacion(
      idCita,
      idMaterial,
    );
    if (!existeRelacion)
      throw new Error("El material no se encuentra asignado a esta cita");
    return await materialesPorCitaRepository.actualizarCantidadMaterial(
      idMaterial,
      idCita,
      cantidad,
    );
  },


  async eliminarCita(id) {
    const cita = await citaRepository.buscarPorId(id);
    if (!cita) throw new Error("Cita no encontrada");
    await citaRepository.eliminar(id);
  },
  // Agrega esta función al citaService
  async obtenerCitasPorPaqueteVendido(idPaqueteVendido) {
    if (!idPaqueteVendido) {
      throw new Error("El ID del paquete vendido es obligatorio");
    }
    const id = parseInt(idPaqueteVendido);
    if (isNaN(id)) {
      throw new Error("El ID del paquete vendido debe ser un número válido");
    }
    return await citaRepository.buscarPorPaqueteVendido(id);
  },
};

module.exports = citaService;
