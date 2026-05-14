// ============================================================
//  LinkedScraper Pro — Backend Server  (API 2)
//  File: backend/src/server.js
// ============================================================

const express   = require("express");
const cors      = require("cors");
const helmet    = require("helmet");
const rateLimit = require("express-rate-limit");
const path      = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../config/.env") });
const logger    = require("./utils/logger");

const linkedinRouter = require("./linkedin/linkedinRouter");
const exportRouter   = require("./export/exportRouter");

const app  = express();
const PORT = process.env.PORT || 5001;

// ── Security Middleware ──────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Rate Limiting ────────────────────────────────────────────
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
app.use("/api/", limiter);

// ── Static exports folder ────────────────────────────────────
app.use("/exports", express.static(path.join(__dirname, "../../exports")));

// ── Routes ───────────────────────────────────────────────────
app.use("/api/linkedin", linkedinRouter);
app.use("/api/export",   exportRouter);

// ── Health Check ─────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({ status: "OK", version: "2.0.0", timestamp: new Date().toISOString() });
});

// ── Global Error Handler ─────────────────────────────────────
app.use((err, req, res, next) => {
  logger.error(`Unhandled error: ${err.message}`);
  res.status(500).json({ error: "Internal server error", message: err.message });
});

const server = app.listen(PORT, () => logger.info(`✅ LinkedScraper Pro running on http://localhost:${PORT}`));

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    logger.error(`Port ${PORT} is already in use. Stop the other process or set PORT to a free port before starting.`);
    process.exit(1);
  }
  logger.error(`Server error: ${err.message}`);
  process.exit(1);
});

module.exports = app;
