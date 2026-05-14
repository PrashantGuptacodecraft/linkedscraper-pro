// ============================================================
//  LinkedScraper Pro — Export Service  (API 2)
//  File: backend/src/export/exportService.js
//  Supports: CSV, XLSX, JSON exports with analytics
// ============================================================

const XLSX   = require("xlsx");
const path   = require("path");
const fs     = require("fs");
const logger = require("../utils/logger");

const EXPORT_DIR = path.join(__dirname, "../../../exports");
if (!fs.existsSync(EXPORT_DIR)) fs.mkdirSync(EXPORT_DIR, { recursive: true });

// ── Export to CSV ─────────────────────────────────────────────
function exportCSV(profiles) {
  const filename = `students_${Date.now()}.csv`;
  const filepath = path.join(EXPORT_DIR, filename);

  const headers = ["Name","Headline","Email","Phone","University","Degree","Graduation Year","Location","Skills","Profile URL","Scraped At"];
  const rows    = profiles.map(p => [
    p.name, p.headline, p.email, p.phone,
    p.university, p.degree, p.gradYear, p.location,
    p.skills, p.profileUrl, p.scrapedAt
  ]);

  const csvContent = [headers, ...rows]
    .map(row => row.map(cell => `"${String(cell || "").replace(/"/g, '""')}"`).join(","))
    .join("\n");

  fs.writeFileSync(filepath, csvContent, "utf8");
  logger.info(`CSV exported: ${filename}`);
  return { filename, filepath, downloadUrl: `/exports/${filename}` };
}

// ── Export to Excel (XLSX) ────────────────────────────────────
function exportExcel(profiles) {
  const filename = `students_${Date.now()}.xlsx`;
  const filepath = path.join(EXPORT_DIR, filename);

  const wb = XLSX.utils.book_new();

  // Sheet 1: All Profiles
  const sheetData = profiles.map((p, i) => ({
    "#":               i + 1,
    "Name":            p.name       || "",
    "Email":           p.email      || "",
    "Phone":           p.phone      || "",
    "Headline":        p.headline   || "",
    "University":      p.university || "",
    "Degree":          p.degree     || "",
    "Graduation Year": p.gradYear   || "",
    "Location":        p.location   || "",
    "Skills":          p.skills     || "",
    "Profile URL":     p.profileUrl || "",
    "Scraped At":      p.scrapedAt  || "",
  }));
  const ws1 = XLSX.utils.json_to_sheet(sheetData);
  ws1["!cols"] = [
    {wch:4},{wch:25},{wch:32},{wch:18},{wch:35},
    {wch:30},{wch:25},{wch:16},{wch:22},{wch:40},{wch:45},{wch:22}
  ];
  XLSX.utils.book_append_sheet(wb, ws1, "All Profiles");

  // Sheet 2: Profiles with Email Only
  const withEmail = profiles.filter(p => p.email);
  const ws2 = XLSX.utils.json_to_sheet(withEmail.map((p,i) => ({
    "#": i+1, "Name": p.name, "Email": p.email, "Phone": p.phone || "",
    "University": p.university, "Grad Year": p.gradYear, "Profile URL": p.profileUrl
  })));
  XLSX.utils.book_append_sheet(wb, ws2, "With Email");

  // Sheet 3: Analytics Summary
  const yearGroups  = groupBy(profiles, "gradYear");
  const uniGroups   = groupBy(profiles, "university");
  const analytics   = [
    { "Metric": "Total Profiles Scraped",   "Value": profiles.length },
    { "Metric": "Profiles with Email",      "Value": profiles.filter(p=>p.email).length },
    { "Metric": "Profiles with Phone",      "Value": profiles.filter(p=>p.phone).length },
    { "Metric": "Profiles with Both",       "Value": profiles.filter(p=>p.email&&p.phone).length },
    { "Metric": "Email Coverage %",         "Value": `${Math.round(profiles.filter(p=>p.email).length/profiles.length*100)}%` },
    { "Metric": "", "Value": "" },
    { "Metric": "=== BY GRADUATION YEAR ===", "Value": "" },
    ...Object.entries(yearGroups).map(([y,arr])=>({ "Metric": `Class of ${y}`, "Value": arr.length })),
    { "Metric": "", "Value": "" },
    { "Metric": "=== TOP UNIVERSITIES ===", "Value": "" },
    ...Object.entries(uniGroups).slice(0,10).map(([u,arr])=>({ "Metric": u||"Unknown", "Value": arr.length })),
  ];
  const ws3 = XLSX.utils.json_to_sheet(analytics);
  ws3["!cols"] = [{wch:35},{wch:20}];
  XLSX.utils.book_append_sheet(wb, ws3, "Analytics");

  XLSX.writeFile(wb, filepath);
  logger.info(`Excel exported: ${filename}`);
  return { filename, filepath, downloadUrl: `/exports/${filename}` };
}

// ── Export to JSON ────────────────────────────────────────────
function exportJSON(profiles) {
  const filename = `students_${Date.now()}.json`;
  const filepath = path.join(EXPORT_DIR, filename);
  const payload  = { exportedAt: new Date().toISOString(), total: profiles.length, profiles };
  fs.writeFileSync(filepath, JSON.stringify(payload, null, 2), "utf8");
  logger.info(`JSON exported: ${filename}`);
  return { filename, filepath, downloadUrl: `/exports/${filename}` };
}

// ── Analytics ─────────────────────────────────────────────────
function generateAnalytics(profiles) {
  const withEmail = profiles.filter(p => p.email).length;
  const withPhone = profiles.filter(p => p.phone).length;
  const byYear    = groupBy(profiles, "gradYear");
  const byUni     = groupBy(profiles, "university");

  const topUnis = Object.entries(byUni)
    .sort((a,b) => b[1].length - a[1].length)
    .slice(0, 10)
    .map(([name, arr]) => ({ name: name || "Unknown", count: arr.length }));

  return {
    total:          profiles.length,
    withEmail,
    withPhone,
    withBoth:       profiles.filter(p => p.email && p.phone).length,
    emailPct:       profiles.length ? Math.round(withEmail / profiles.length * 100) : 0,
    phonePct:       profiles.length ? Math.round(withPhone / profiles.length * 100) : 0,
    byYear:         Object.entries(byYear).map(([y,arr]) => ({ year: y, count: arr.length })),
    topUniversities: topUnis,
  };
}

// ── Helpers ───────────────────────────────────────────────────
function groupBy(arr, key) {
  return arr.reduce((acc, item) => {
    const k = item[key] || "Unknown";
    acc[k] = acc[k] || [];
    acc[k].push(item);
    return acc;
  }, {});
}

module.exports = { exportCSV, exportExcel, exportJSON, generateAnalytics };
