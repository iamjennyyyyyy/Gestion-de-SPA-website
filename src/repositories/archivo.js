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

module.exports = { setActivo, limpiarFijosHuerfanos, TABLAS };