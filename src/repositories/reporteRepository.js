const pool = require("../config/database");

class ReporteRepository {
  async generarIngresosPorMes(fechaMes) {
    const result = await pool.query(
      `SELECT * FROM generar_ingresos_por_mes($1)`,
      [fechaMes],
    );
    return result.rows[0];
  }

  async obtenerTop3Tratamientos() {
    const result = await pool.query(
      `SELECT * FROM vw_top_3_tratamientos_mas_solicitados`,
    );
    return result.rows;
  }

  async obtenerEmpleadosPorCliente(idCliente) {
    const result = await pool.query(
      `SELECT * FROM buscar_empleados_por_cliente($1)`,
      [idCliente],
    );
    return result.rows;
  }

  async buscarServiciosPorClientePorIntervalo(
    idCliente,
    fechaInicio,
    fechaFin,
  ) {
    const result = await pool.query(
      `SELECT * FROM buscarServiciosPorClientePorIntervalo($1, $2, $3)`,
      [idCliente, fechaInicio, fechaFin],
    );
    return result.rows;
  }

  async obtenerReporteDiscrepanciasCompleto(anio, mes) {
    const result = await pool.query(
      `SELECT * FROM reporte_discrepancias_completo($1, $2)`,
      [anio, mes],
    );
    return result.rows;
  }

  async obtenerReporteResumenPorTratamiento(anio, mes) {
    const result = await pool.query(
      `SELECT * FROM reporte_resumen_por_tratamiento($1, $2)`,
      [anio, mes],
    );
    return result.rows;
  }

  async ingresosMensuales() {
  const result = await pool.query(`
    WITH t AS (
      SELECT to_char(fecha, 'YYYY-MM') AS mes, COUNT(*)::int AS cantidad, SUM(precio) AS ingresos
      FROM citas
      WHERE estado = 'realizada' AND idpaquetevendido IS NULL
      GROUP BY 1
    ), p AS (
      SELECT to_char(fechacompra, 'YYYY-MM') AS mes, COUNT(*)::int AS cantidad, SUM(precio) AS ingresos
      FROM paquetevendido
      GROUP BY 1
    )
    SELECT COALESCE(t.mes, p.mes) AS mes,
          COALESCE(t.cantidad, 0) AS tratamientos,
          COALESCE(t.ingresos, 0) AS ingresos_tratamientos,
          COALESCE(p.cantidad, 0) AS paquetes,
          COALESCE(p.ingresos, 0) AS ingresos_paquetes
    FROM t FULL JOIN p ON p.mes = t.mes
    ORDER BY 1 DESC`);
  return result.rows;
}

  async refrescarTop3() {
    await pool.query("REFRESH MATERIALIZED VIEW vw_top_3_tratamientos_mas_solicitados");
  }

  async obtenerEmpleadosPorClientePaginado(idCliente, { limit, offset }) {
    const total = (
      await pool.query(`SELECT count(*)::int AS n FROM buscar_empleados_por_cliente($1)`, [idCliente])
    ).rows[0].n;
    const { rows } = await pool.query(
      `SELECT * FROM buscar_empleados_por_cliente($1) ORDER BY nombre LIMIT $2 OFFSET $3`,
      [idCliente, limit, offset],
    );
    return { rows, total };
  }

  async buscarServiciosPorClientePorIntervaloPaginado(idCliente, fechaInicio, fechaFin, { limit, offset }) {
    const total = (
      await pool.query(
        `SELECT count(*)::int AS n FROM buscarServiciosPorClientePorIntervalo($1, $2, $3)`,
        [idCliente, fechaInicio, fechaFin],
      )
    ).rows[0].n;
    const { rows } = await pool.query(
      `SELECT * FROM buscarServiciosPorClientePorIntervalo($1, $2, $3)
      ORDER BY fecha_servicio DESC, nombre_servicio, tipo_servicio
      LIMIT $4 OFFSET $5`,
      [idCliente, fechaInicio, fechaFin, limit, offset],
    );
    return { rows, total };
  }
}

module.exports = new ReporteRepository();
