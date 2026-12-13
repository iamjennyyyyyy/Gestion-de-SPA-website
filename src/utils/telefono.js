function limpiarTelefono(valor, min = 7, max = 15) {
  const limpio = String(valor).replace(/[\s\-\(\)]/g, "");
  if (!/^\d+$/.test(limpio)) throw new Error("El teléfono debe contener solo números");
  if (limpio.length < min || limpio.length > max)
    throw new Error(`El teléfono debe tener entre ${min} y ${max} dígitos`);
  return limpio;
}
module.exports = { limpiarTelefono };