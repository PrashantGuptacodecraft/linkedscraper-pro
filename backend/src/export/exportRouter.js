// ============================================================
//  LinkedScraper Pro — Export Router  (API 2)
//  File: backend/src/export/exportRouter.js
// ============================================================

const express = require("express");
const router  = express.Router();
const { exportCSV, exportExcel, exportJSON, generateAnalytics } = require("./exportService");
const logger  = require("../utils/logger");

// POST /api/export/csv
router.post("/csv", (req, res) => {
  const { profiles } = req.body;
  if (!profiles?.length) return res.status(400).json({ error: "No profiles to export" });
  const result = exportCSV(profiles);
  res.json({ success: true, ...result });
});

// POST /api/export/excel
router.post("/excel", (req, res) => {
  const { profiles } = req.body;
  if (!profiles?.length) return res.status(400).json({ error: "No profiles to export" });
  const result = exportExcel(profiles);
  res.json({ success: true, ...result });
});

// POST /api/export/json
router.post("/json", (req, res) => {
  const { profiles } = req.body;
  if (!profiles?.length) return res.status(400).json({ error: "No profiles to export" });
  const result = exportJSON(profiles);
  res.json({ success: true, ...result });
});

// POST /api/export/analytics
router.post("/analytics", (req, res) => {
  const { profiles } = req.body;
  if (!profiles?.length) return res.status(400).json({ error: "No profiles" });
  const analytics = generateAnalytics(profiles);
  res.json({ success: true, analytics });
});

module.exports = router;
