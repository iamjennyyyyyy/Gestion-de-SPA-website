const paqueteVendidoRepository = require("../repositories/paqueteVendidoRepository");
const paqueteRepository = require("../repositories/paqueteRepository");
const clienteRepository = require("../repositories/clienteRepository");
const PaqueteVendido = require("../models/PaqueteVendido");
const tratamientoService = require("./tratamientoService");
const Cita = require("../models/Cita");
const citaRepository = require("../repositories/citaRepository");
const reporteService = require("../services/reporteService");

const aMin = (hora) => { const [h, m] = hora.split(":").map(Number); return h * 60 + m; };

const paqueteVendidoService = {
  async listarPaquetesV() {
    return await paqueteVendidoRepository.listarTodos();
  },

  async obtenerPaqueteVPorId(id) {
    const paquete = await paqueteVendidoRepository.buscarPorId(id);
    if (!paquete) throw new Error("Paquete vendido no encontrado");
    return paquete;
  },

  async obtenerPaquetesVPorIntervaloPrecio(precioMin, precioMax) {
    if (!precioMin || !precioMax)
      throw new Error("Los precios son obligatorios");
    return await paqueteVendidoRepository.buscarPorIntervaloPrecio(
      precioMin,
      precioMax,
    );
  },

  async obtenerPaquetesVPorDuracionTotal(duracion) {
    if (!duracion) throw new Error("La duración es obligatoria");
    return await paqueteVendidoRepository.buscarPorDuracionTotal(duracion);
  },

  async obtenerPaquetesVPorFechaInicio(fechaInicio) {
    if (!fechaInicio) throw new Error("La fecha de inicio es obligatoria");
    return await paqueteVendidoRepository.buscarPorFechaInicio(fechaInicio);
  },

  async obtenerPaquetesVPorFechaCompra(fechaCompra) {
    if (!fechaCompra) throw new Error("La fecha de compra es obligatoria");
    return await paqueteVendidoRepository.buscarPorFechaCompra(fechaCompra);
  },

  async obtenerPaquetesVPorFechaFin(fechaFin) {
    if (!fechaFin) throw new Error("La fecha de fin es obligatoria");
    return await paqueteVendidoRepository.buscarPorFechaFin(fechaFin);
  },

  async obtenerPaquetesVPorIntervaloFechasInicio(fecha1, fecha2) {
    if (!fecha1 || !fecha2) throw new Error("Las fechas son obligatorias");
    return await paqueteVendidoRepository.buscarPorIntervaloFechasInicio(
      fecha1,
      fecha2,
    );
  },

  async obtenerPaquetesVPorIntervaloFechasFin(fecha1, fecha2) {
    if (!fecha1 || !fecha2) throw new Error("Las fechas son obligatorias");
    return await paqueteVendidoRepository.buscarPorIntervaloFechasFin(
      fecha1,
      fecha2,
    );
  },

  async obtenerPaquetesVPorIntervaloFechasCompra(fecha1, fecha2) {
    if (!fecha1 || !fecha2) throw new Error("Las fechas son obligatorias");
    return await paqueteVendidoRepository.buscarPorIntervaloFechasCompra(
      fecha1,
      fecha2,
    );
  },

    async crearPaqueteV(datos) {
    let paquete = null;
    if (datos.idpaquete) {
      paquete = await paqueteRepository.buscarPorId(datos.idpaquete);
      if (!paquete) throw new Error("El paquete no existe");
    }
    if (datos.idcliente) {
      const cliente = await clienteRepository.buscarPorId(datos.idcliente);
      if (!cliente) throw new Error("El cliente no existe");
    }
    const paqueteVendido = new PaqueteVendido(datos);
    paqueteVendido.validar(); // ya garantiza que idpaquete existe antes de llegar aquí
    return await paqueteVendidoRepository.crear({
      ...datos,
      nombrepaquete: paquete.paquetenombre,
      duraciontotal: paquete.duraciontotal,
    });
  },

  async actualizarPaqueteV(id, datos) {
    const existente = await paqueteVendidoRepository.buscarPorId(id);
    if (!existente) throw new Error("Paquete vendido no encontrado");
    if (datos.idpaquete && datos.idpaquete !== existente.idpaquete) {
      const paquete = await paqueteRepository.buscarPorId(datos.idpaquete);
      if (!paquete) throw new Error("El paquete no existe");
    }
    if (datos.idcliente && datos.idcliente !== existente.idcliente) {
      const cliente = await clienteRepository.buscarPorId(datos.idcliente);
      if (!cliente) throw new Error("El cliente no existe");
    }
    PaqueteVendido.validarActualizacion(datos);
    return await paqueteVendidoRepository.actualizar(id, datos);
  },

  async eliminarPaqueteV(id) {
    const paquete = await paqueteVendidoRepository.buscarPorId(id);
    if (!paquete) throw new Error("Paquete vendido no encontrado");
    await paqueteVendidoRepository.eliminar(id);
  },

  async venderPaquete({ idpaquete, idcliente, citas }) {
  const paquete = await paqueteRepository.buscarPorId(idpaquete);
  if (!paquete) throw new Error("El paquete no existe");
  if (!(await clienteRepository.buscarPorId(idcliente))) throw new Error("El cliente no existe");

  const tratamientos = await paqueteRepository.buscarTratamientosPorPaquete(idpaquete);
  if (!tratamientos.length) throw new Error("El paquete no tiene tratamientos");
  if (!Array.isArray(citas) || citas.length !== tratamientos.length)
    throw new Error("Debes agendar exactamente una cita por cada tratamiento del paquete");

  const duraciones = new Map(tratamientos.map((t) => [t.idtratamiento, t.duracion]));
  const vistos = new Set();
  const agenda = [];
  for (const c of citas) {
    const idt = Number(c.idtratamiento);
    if (!duraciones.has(idt) || vistos.has(idt))
      throw new Error("Las citas no coinciden con los tratamientos del paquete");
    vistos.add(idt);

    const cita = new Cita({
      idcliente, idtratamiento: idt, idempleado: c.idempleado,
      fecha: c.fecha, hora: c.hora, precio: 0,
    });
    Cita.validarHorario(cita.hora, duraciones.get(idt));
    cita.validar(); // fecha, hora, domingos, horario

    if (!(await tratamientoService.empleadoPuedeAtender(cita.idempleado, idt)))
      throw new Error("Un empleado elegido no puede atender el tratamiento asignado");

    agenda.push({ idtratamiento: idt, idempleado: Number(cita.idempleado),
                  fecha: cita.fecha, hora: cita.hora, duracion: duraciones.get(idt) });
  }

  // El cliente no puede estar en dos tratamientos a la vez
  for (let i = 0; i < agenda.length; i++)
    for (let j = i + 1; j < agenda.length; j++) {
      const a = agenda[i], b = agenda[j];
      if (a.fecha !== b.fecha) continue;
      if (aMin(a.hora) < aMin(b.hora) + b.duracion && aMin(b.hora) < aMin(a.hora) + a.duracion)
        throw new Error("Dos tratamientos del paquete se solapan en el tiempo");
    }

  const fechas = agenda.map((a) => a.fecha).sort();
  try {
    // venderPaquete: dentro del try
    const pv = await paqueteVendidoRepository.venderConCitas({
      paquete, idcliente, fechainicio: fechas[0], fechafin: fechas[fechas.length - 1], citas: agenda,
    });
    reporteService.refrescarTop3Diferido();
    return pv;
  } catch (e) {
    if (e.code === "23503") throw new Error("Cliente, empleado o tratamiento inexistente");
    throw e;
  }
},

async cancelarCitas(id) {
  const canceladas = await citaRepository.cancelarPendientesDePaquete(id);
  reporteService.refrescarTop3Diferido();
  return { canceladas };
},
};

module.exports = paqueteVendidoService;
