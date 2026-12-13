const express = require("express");
const router = express.Router();
const pool = require("../config/database");
const { setActivo, TABLAS } = require("../repositories/archivo");

// Para restaurar, el padre debe estar activo
const REQUIERE = {
  categorias: ["SELECT a.activo FROM categorias c JOIN areas a ON a.idarea = c.idarea WHERE c.idcategoria = $1", "su área está eliminada"],
  tratamientos: ["SELECT c.activo FROM tratamientos t JOIN categorias c ON c.idcategoria = t.idcategoria WHERE t.idtratamiento = $1", "su categoría está eliminada"],
  empleados: ["SELECT d.activo FROM empleados e JOIN distritos d ON d.iddistrito = e.iddistrito WHERE e.idempleado = $1", "su distrito está eliminado"],
};

router.post("/:tabla/:id", async (req, res) => {
  const { tabla } = req.params;
  const id = parseInt(req.params.id);
  if (!Object.hasOwn(TABLAS, tabla) || !Number.isInteger(id))
    return res.status(400).json({ success: false, error: "Solicitud no válida" });
  try {
    if (REQUIERE[tabla]) {
      const [sql, motivo] = REQUIERE[tabla];
      const p = (await pool.query(sql, [id])).rows[0];
      if (p && !p.activo)
        return res.status(400).json({ success: false, error: `No se puede restaurar: ${motivo}. Restáuralo primero.` });
    }
    const r = await setActivo(tabla, id, true);
    if (!r) return res.status(404).json({ success: false, error: "No encontrado" });
    res.json({ success: true, data: r });
  } catch (e) {
    res.status(400).json({ success: false, error: e.message });
  }
});

module.exports = router;