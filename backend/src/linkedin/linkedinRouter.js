// ============================================================
//  LinkedScraper Pro — LinkedIn Router  (API 2)
//  File: backend/src/linkedin/linkedinRouter.js
//  Features: SSE real-time streaming, session management
// ============================================================

const express  = require("express");
const router   = express.Router();
const { loginLinkedIn, searchStudentProfiles, stopScraping, closeBrowser, getState, canScrape } = require("./linkedinService");
const logger   = require("../utils/logger");

// Active SSE clients
const sseClients = new Set();

// Broadcast to all SSE clients
function broadcast(data) {
  sseClients.forEach(res => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  });
}

// POST /api/linkedin/login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "Email and password required" });
  logger.info(`LinkedIn login attempt: ${email}`);
  const result = await loginLinkedIn(email, password);
  res.json(result);
});

// POST /api/linkedin/scrape
// Starts scraping and streams progress via SSE broadcast
router.post("/scrape", async (req, res) => {
  if (getState().isRunning) {
    return res.status(409).json({ success: false, message: "A scrape is already in progress" });
  }

  if (!canScrape()) {
    return res.status(400).json({ success: false, message: "LinkedIn session not ready. Log in first, or continue in demo mode." });
  }

  const {
    graduationYears = ["2024", "2025"],
    maxProfiles = 50,
    keywords = "",
    location = "",
    university = "",
    degree = "",
  } = req.body;

  res.json({ success: true, message: `Scraping started for ${maxProfiles} profiles` });

  // Run scraping in background, broadcast progress
  searchStudentProfiles({
    graduationYears, maxProfiles, keywords, location, university, degree,
    onProgress: (state) => broadcast({ type: "progress", ...state }),
  }).then(result => {
    if (!result.success) {
      broadcast({ type: "error", message: result.message || "Scraping failed", profiles: result.profiles || [] });
      logger.error(`Scraping failed: ${result.message || "Unknown error"}`);
      return;
    }

    broadcast({ type: "complete", ...result });
    logger.info(`Scraping complete: ${result.total} profiles`);
  }).catch(err => {
    broadcast({ type: "error", message: err.message });
  });
});

// GET /api/linkedin/stream  — SSE endpoint
router.get("/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.flushHeaders();

  sseClients.add(res);
  res.write(`data: ${JSON.stringify({ type: "connected" })}\n\n`);
  logger.info(`SSE client connected (total: ${sseClients.size})`);

  req.on("close", () => {
    sseClients.delete(res);
    logger.info(`SSE client disconnected (total: ${sseClients.size})`);
  });
});

// GET /api/linkedin/state  — get current scrape state
router.get("/state", (req, res) => {
  res.json(getState());
});

// POST /api/linkedin/stop
router.post("/stop", (req, res) => {
  const result = stopScraping();
  broadcast({ type: "stopped", ...result });
  res.json(result);
});

// POST /api/linkedin/logout
router.post("/logout", async (req, res) => {
  await closeBrowser();
  res.json({ success: true, message: "Browser closed" });
});

module.exports = router;
