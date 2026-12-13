const pool = require("../config/database");
const { setActivo, reevaluarFijo } = require("./archivo");


const BASE = `
    SELECT t.*, tr.activo
    FROM vw_tratamientos t
    JOIN tratamientos tr
        ON tr.idtratamiento = t.idtratamiento
`;


const areaDe = async (c, idTratamiento) =>
  (await c.query(
    `SELECT k.idarea FROM tratamientos t
     LEFT JOIN categorias k ON k.idcategoria = t.idcategoria
     WHERE t.idtratamiento = $1`, [idTratamiento])).rows[0]?.idarea ?? null;

class TratamientoRepository {
  async listarTodos(inc = false) {
    const result = await pool.query(
      `${BASE} ${inc ? "" : "WHERE tr.activo"} ORDER BY t.idtratamiento`,
    );
    return result.rows;
  }

  async buscarPorId(id) {
    const result = await pool.query(`${BASE} WHERE t.idtratamiento = $1`, [id]);
    return result.rows[0];
  }

  async buscarPorNombre(nombre) {
    const result = await pool.query(`${BASE} WHERE t.nombre = $1`, [nombre]);
    return result.rows[0];
  }

  async buscarPorCategoria(idcategoria) {
    const result = await pool.query(
      `${BASE} WHERE t.idcategoria = $1 AND tr.activo ORDER BY t.idtratamiento`,
      [idcategoria],
    );
    return result.rows;
  }

  //RELACION EMPLEADOSFIJOSPORTRATAMIENTO / TRATAMIENTO - EMPLEADOS
  async buscarEmpleadosPorTratamiento(idTratamiento) {
    const result = await pool.query(
      `SELECT idempleado, nombre, dni, especialidad, esfijo, horastrabajo, direccion, telefono
            FROM empleados e
            INNER JOIN empleadosFijosPorTratamiento ept ON ept.idempleadofijo = e.idempleado
            WHERE ept.idtratamiento = $1
            ORDER BY e.nombre`,
      [idTratamiento],
    );
    return result.rows;
  }

  async buscarTratamientosPorEmpleadoAsignado(idEmpleado) {
    const result = await pool.query(
      `SELECT t.nombre as tratamientonombre, c.nombre as categorianombre, t.precio, t.duracion, t.descripcion
            FROM tratamientos t
            INNER JOIN categorias c ON c.idcategoria = t.idcategoria
            INNER JOIN empleadosfijosportratamiento eft ON eft.idtratamiento = t.idtratamiento
            WHERE eft.idempleadofijo = $1 AND t.activo
            ORDER BY t.nombre`,
      [idEmpleado],
    );
    return result.rows;
  }

  // Asigna como fijo: el empleado pasa a ser fijo del área de la categoría del tratamiento
  async asignarEmpleadoAUnTratamiento(idEmpleado, idTratamiento) {
    return pool.withTransaction(async (c) => {
      const idArea = await areaDe(c, idTratamiento);
      if (!idArea) throw new Error("La categoría del tratamiento no tiene un área asignada");
      // El trigger de empleadosporarea marca empleados.esfijo = true
      await c.query(
        `INSERT INTO empleadosporarea (idempleado, idarea, esfijo) VALUES ($1, $2, true)
         ON CONFLICT (idempleado, idarea) DO UPDATE SET esfijo = true`,
        [idEmpleado, idArea],
      );
      const r = await c.query(
        `INSERT INTO empleadosfijosportratamiento (idempleadofijo, idtratamiento)
         VALUES ($1, $2) RETURNING *`,
        [idEmpleado, idTratamiento],
      );
      return r.rows[0];
    });
  }

  // Quita la asignación; si era su último tratamiento fijo deja de ser fijo
  async desasignarEmpleadoDeUnTratamiento(idEmpleado, idTratamiento) {
    return pool.withTransaction(async (c) => {
      const idArea = await areaDe(c, idTratamiento);
      const r = await c.query(
        `DELETE FROM empleadosfijosportratamiento
         WHERE idempleadofijo = $1 AND idtratamiento = $2 RETURNING *`,
        [idEmpleado, idTratamiento],
      );
      const { esfijo } = await reevaluarFijo(c, idEmpleado, idArea);
      return { relacion: r.rows[0], dejoDeSerFijo: !esfijo };
    });
  }

  async existeRelacion(idEmpleado, idTratamiento) {
    const result = await pool.query(
      `SELECT *
            FROM empleadosfijosportratamiento
            WHERE idempleadofijo = $1 AND idtratamiento = $2`,
      [idEmpleado, idTratamiento],
    );
    return result.rows[0];
  }

  async crear(datos) {
    const valores = [];
    const campos = [];

    if (datos.nombre !== undefined) { campos.push(`nombre`); valores.push(datos.nombre); }
    if (datos.precio !== undefined) { campos.push(`precio`); valores.push(datos.precio); }
    if (datos.descripcion !== undefined) { campos.push(`descripcion`); valores.push(datos.descripcion); }
    if (datos.duracion !== undefined) { campos.push(`duracion`); valores.push(datos.duracion); }
    if (datos.idcategoria !== undefined) { campos.push(`idcategoria`); valores.push(datos.idcategoria); }

    if (campos.length === 0) {
      throw new Error("No hay datos para crear el tratamiento");
    }

    const placeholders = valores.map((_, i) => `$${i + 1}`).join(", ");
    const query = `INSERT INTO tratamientos (${campos.join(", ")}) VALUES (${placeholders}) RETURNING *`;

    const result = await pool.query(query, valores);
    return result.rows[0];
  }

  async actualizar(id, datos) {
    const valores = [];
    const sets = [];
    let contador = 1;

    if (datos.nombre !== undefined) { sets.push(`nombre = $${contador}`); valores.push(datos.nombre); contador++; }
    if (datos.precio !== undefined) { sets.push(`precio = $${contador}`); valores.push(datos.precio); contador++; }
    if (datos.descripcion !== undefined) { sets.push(`descripcion = $${contador}`); valores.push(datos.descripcion); contador++; }
    if (datos.duracion !== undefined) { sets.push(`duracion = $${contador}`); valores.push(datos.duracion); contador++; }
    if (datos.idcategoria !== undefined) { sets.push(`idcategoria = $${contador}`); valores.push(datos.idcategoria); contador++; }

    if (sets.length === 0) {
      throw new Error("No hay datos para actualizar");
    }

    valores.push(id);
    const query = `UPDATE tratamientos SET ${sets.join(", ")} WHERE idtratamiento = $${contador} RETURNING *`;

    const result = await pool.query(query, valores);
    return result.rows[0];
  }

  // Borrado lógico. Se conservan materialesportratamiento para que el reporte de
  // discrepancias de meses pasados siga cuadrando (planificado vs utilizado).
  async eliminar(id) {
    return pool.withTransaction(async (c) => {
      const idArea = await areaDe(c, id);
      const fijos = (await c.query(
        "DELETE FROM empleadosfijosportratamiento WHERE idtratamiento = $1 RETURNING idempleadofijo",
        [id])).rows;
      await c.query("DELETE FROM contenidopaquete WHERE idtratamiento = $1", [id]);
      // Quien se quede sin tratamientos fijos deja de ser fijo
      for (const f of fijos) await reevaluarFijo(c, f.idempleadofijo, idArea);
      return await setActivo("tratamientos", id, false, c);
    });
  }

  async moverACategoria(idCategoriaOrigen, idCategoriaDestino) {
    const result = await pool.query(
      `UPDATE tratamientos SET idcategoria = $1 WHERE idcategoria = $2 RETURNING *`,
      [idCategoriaDestino, idCategoriaOrigen],
    );
    return result.rows;
  }

  async buscarAreaPorTratamiento(idTratamiento) {
    const result = await pool.query(
      `SELECT a.idarea, a.nombre
            FROM areas a
            INNER JOIN categorias c ON c.idarea = a.idarea
            INNER JOIN tratamientos t ON t.idcategoria = c.idcategoria
            WHERE t.idtratamiento = $1`,
      [idTratamiento],
    );
    return result.rows[0];
  }

  async eliminarConAsignaciones(id) {
    return pool.withTransaction(async (c) => {
      await c.query("DELETE FROM materialesportratamiento WHERE idtratamiento = $1", [id]);
      await c.query("DELETE FROM empleadosfijosportratamiento WHERE idtratamiento = $1", [id]);
      const r = await c.query("DELETE FROM tratamientos WHERE idtratamiento = $1 RETURNING *", [id]);
      return r.rows[0];
    });
  }

  async ocupacion(idsEmpleado, fecha, hora, duracion, excluirCita) {
    const r = await pool.query(
      `SELECT c.idempleado, c.hora AS desde,
              (c.hora + t.duracion * interval '1 minute') AS hasta
       FROM citas c JOIN tratamientos t ON t.idtratamiento = c.idtratamiento
       WHERE c.idempleado = ANY($1::int[]) AND c.fecha = $2 AND c.estado <> 'cancelada'
         AND ($5::int IS NULL OR c.idcita <> $5::int)
         AND $3::time < c.hora + t.duracion * interval '1 minute'
         AND c.hora < $3::time + $4::int * interval '1 minute'`,
      [idsEmpleado, fecha, hora, duracion, excluirCita ?? null]);
    return r.rows;
  }
}

module.exports = new TratamientoRepository();