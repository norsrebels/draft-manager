import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to parse JSON bodies
  app.use(express.json({ limit: "10mb" }));

  // In-memory room storage for live-syncing draft state
  const rooms = new Map<string, any>();

  // --- API ROUTES ---

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Create a new draft room
  app.post("/api/rooms", (req, res) => {
    try {
      // Generate a clean 6-character room code (uppercase alphanumeric)
      const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
      rooms.set(roomId, req.body);
      res.json({ id: roomId });
    } catch (error) {
      res.status(500).json({ error: "Failed to create room" });
    }
  });

  // Update an existing draft room state
  app.put("/api/rooms/:id", (req, res) => {
    try {
      const { id } = req.params;
      if (rooms.has(id)) {
        rooms.set(id, req.body);
        res.json({ success: true });
      } else {
        res.status(404).json({ error: "Room not found" });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to update room" });
    }
  });

  // Fetch the latest state of a draft room
  app.get("/api/rooms/:id", (req, res) => {
    try {
      const { id } = req.params;
      if (rooms.has(id)) {
        res.json(rooms.get(id));
      } else {
        res.status(404).json({ error: "Room not found" });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch room state" });
    }
  });

  // --- VITE & STATIC FILES SERVING ---

  if (process.env.NODE_ENV !== "production") {
    // Mount Vite dev server in development
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve compiled build assets in production
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Running full-stack on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
