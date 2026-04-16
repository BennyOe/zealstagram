import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { PORT, UPLOADS_DIR } from "./server/config";
import { initDatabase } from "./server/db";
import { authenticate } from "./server/auth";
import { createEventBus } from "./server/events";
import { registerAuthRoutes } from "./server/routes/auth";
import { registerPostRoutes } from "./server/routes/posts";
import { registerUserRoutes } from "./server/routes/users";

async function startServer() {
  initDatabase();

  const app = express();
  const events = createEventBus();

  app.use(express.json());
  app.use("/uploads", express.static(UPLOADS_DIR));

  registerAuthRoutes(app);
  registerUserRoutes(app, events);
  registerPostRoutes(app, events);

  app.get("/api/events", authenticate, (req: any, res: any) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
    events.registerClient(res);

    const heartbeat = setInterval(() => {
      res.write(`event: heartbeat\ndata: ${Date.now()}\n\n`);
    }, 30000);

    req.on("close", () => {
      clearInterval(heartbeat);
      events.removeClient(res);
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
