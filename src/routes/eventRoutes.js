const express = require("express");
const router = express.Router();
const { subscribe } = require("../events");

router.get("/", (req, res) => {
    res.set({
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
    });
    res.flushHeaders();
    res.write(": ok\n\n");

    const off = subscribe(res);
    const ping = setInterval(() => res.write(": ping\n\n"), 25000);
    const bye = setTimeout(() => res.end(), Math.max(1000, req.usuario.exp * 1000 - Date.now()));
    res.on("close", () => { clearInterval(ping); clearTimeout(bye); off(); });
});

module.exports = router;