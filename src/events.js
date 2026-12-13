const clients = new Set();
const SKIP = new Set(["/auth/login", "/auth/refresh", "/auth/mi-password"]);

const subscribe = (res) => {
  clients.add(res);
  return () => clients.delete(res);
};

const broadcast = () => {
  for (const res of clients) res.write("event: change\ndata: 1\n\n");
};

// Cualquier escritura exitosa en la API avisa a los clientes conectados
const notifyOnWrite = (req, res, next) => {
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !SKIP.has(req.path)) {
    res.on("finish", () => { if (res.statusCode < 400) broadcast(); });
  }
  next();
};

module.exports = { subscribe, broadcast, notifyOnWrite };