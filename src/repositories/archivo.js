const pool = require("../config/database");

const TABLAS = {
  areas: "idarea", categorias: "idcategoria", distritos: "iddistrito",
  tratamientos: "idtratamiento", paquetes: "idpaquete", empleados: "idempleado", clientes: "idcliente",
};

async function setActivo(tabla, id, activo, client = pool) {
  if (!Object.hasOwn(TABLAS, tabla)) throw new Error("Tabla no permitida");
  const r = await client.query(
    `UPDATE ${tabla} SET activo = $1 WHERE ${TABLAS[tabla]} = $2 RETURNING *`, [activo, id]);
  return r.rows[0];
}

// Un empleado solo puede ser fijo de un tratamiento si es fijo en el área de su categoría
async function limpiarFijosHuerfanos(c) {
  await c.query(
    `DELETE FROM empleadosfijosportratamiento ef
     USING tratamientos t, categorias k
     WHERE t.idtratamiento = ef.idtratamiento AND k.idcategoria = t.idcategoria
       AND NOT EXISTS (SELECT 1 FROM empleadosporarea x
                       WHERE x.idempleado = ef.idempleadofijo AND x.idarea = k.idarea AND x.esfijo)`);
}

// Se llama DESPUÉS de quitarle un tratamiento fijo a un empleado.
// - Si ya no le queda ninguno en esa área (o en ninguna), deja de ser fijo ahí y queda como suplente.
// - El trigger de empleadosporarea recalcula empleados.esfijo y el conteo del área.
// Devuelve { esfijo }: estado final del empleado.
async function reevaluarFijo(c, idEmpleado, idArea) {
  const quedan = (await c.query(
    "SELECT count(*)::int AS n FROM empleadosfijosportratamiento WHERE idempleadofijo = $1",
    [idEmpleado])).rows[0].n;

  await c.query(
    `UPDATE empleadosporarea epa SET esfijo = false
     WHERE epa.idempleado = $1 AND epa.esfijo
       AND ($3::int = 0 OR epa.idarea = $2::int)
       AND NOT EXISTS (
         SELECT 1 FROM empleadosfijosportratamiento ef
         JOIN tratamientos t ON t.idtratamiento = ef.idtratamiento
         JOIN categorias k ON k.idcategoria = t.idcategoria
         WHERE ef.idempleadofijo = epa.idempleado AND k.idarea = epa.idarea)`,
    [idEmpleado, idArea, quedan]);

  if (quedan === 0)
    await c.query("UPDATE empleados SET esfijo = false WHERE idempleado = $1 AND esfijo", [idEmpleado]);

  const e = (await c.query("SELECT esfijo FROM empleados WHERE idempleado = $1", [idEmpleado])).rows[0];
  return { esfijo: Boolean(e?.esfijo) };
}

module.exports = { setActivo, limpiarFijosHuerfanos, reevaluarFijo, TABLAS };