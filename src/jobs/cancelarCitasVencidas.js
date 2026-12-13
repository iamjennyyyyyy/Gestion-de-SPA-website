const cron = require("node-cron");
const citaRepository = require("../repositories/citaRepository");
const { broadcast } = require("../events");

const run = async () => {
  try {
    const n = await citaRepository.cancelarPendientesVencidas();
    if (n) { console.log(`Citas vencidas canceladas: ${n}`); broadcast(); }  } catch (e) {
    console.error("Error cancelando citas vencidas:", e.message);
  }
};

cron.schedule("5 0 * * *", run); // 00:05 cada día
run(); // y al arrancar el servidor
console.log("Jobs programados: cancelar citas vencidas");