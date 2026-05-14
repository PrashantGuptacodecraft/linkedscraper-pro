# 🎓 LinkedScraper Pro — API 2
### LinkedIn Student Profile Harvester (Class 2024 & 2025)

---

## 📁 Project Structure

```
linkedscraper-pro/
├── backend/
│   ├── src/
│   │   ├── server.js                  ← Express server (port 5001)
│   │   ├── linkedin/
│   │   │   ├── linkedinService.js     ← Playwright scraper (stealth mode)
│   │   │   └── linkedinRouter.js      ← Routes + SSE real-time streaming
│   │   ├── export/
│   │   │   ├── exportService.js       ← CSV / XLSX / JSON exporter
│   │   │   └── exportRouter.js        ← Export API routes
│   │   └── utils/logger.js            ← Winston logger
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.js                     ← Full React Dashboard
│   │   └── api.js                     ← Axios + SSE client
│   └── package.json
├── config/.env                        ← Credentials
├── exports/                           ← Downloaded files saved here
├── logs/                              ← App + error logs
└── README.md
```

---

## 🚀 Setup & Run

### Step 1 — Install
```bash
cd backend && npm install && npx playwright install chromium
cd ../frontend && npm install
```

### Step 2 — Start Backend
```bash
cd backend && npm run dev
# http://localhost:5001
```

### Step 3 — Start Frontend
```bash
cd frontend && npm start
# http://localhost:3000
```

---

## ✨ Advanced Features

| Feature | Description |
|---------|-------------|
| 🤖 Stealth Browser | Anti-detection (removes webdriver fingerprint, blocks image/font loads) |
| 📡 Real-Time SSE | Live progress streaming — see profiles appear as they're scraped |
| 🎓 Year Filter | Target Class 2024, 2025, or custom year combos |
| 📧 Email Extraction | Regex from post text + contact info modal visit |
| 📞 Phone Extraction | Regex parsing from public profile data |
| 🏫 University Filter | Target specific colleges/universities |
| 🔍 Keyword Filter | Filter by job title, skills, degree |
| 📊 Analytics Dashboard | Coverage stats, year breakdown, top universities |
| 📋 3 Export Formats | CSV, Excel (3 sheets + analytics), JSON |
| ✅ Row Selection | Multi-select, export only chosen profiles |
| 🔄 Human-like Delays | Random delays (1.8s–3.5s) to avoid detection |
| 🛡 Rate Limiting | Express rate limiter + helmet security headers |
| 📟 Activity Logs | Full timestamped log of every action |

---

## 📡 API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| POST | /api/linkedin/login | Login LinkedIn |
| POST | /api/linkedin/scrape | Start scraping (async) |
| GET  | /api/linkedin/stream | SSE real-time progress |
| GET  | /api/linkedin/state  | Current session state |
| POST | /api/linkedin/stop   | Stop scraping |
| POST | /api/linkedin/logout | Close browser |
| POST | /api/export/csv      | Export as CSV |
| POST | /api/export/excel    | Export as XLSX (3 sheets) |
| POST | /api/export/json     | Export as JSON |
| POST | /api/export/analytics| Get analytics object |

---

## ⚠️ Important Notes

1. **LinkedIn TOS**: Use responsibly. LinkedIn restricts automated scraping.
2. **Secondary Account**: Always use a secondary LinkedIn account for scraping.
3. **2FA**: If triggered, set `HEADLESS=false` in `.env` to handle manually.
4. **Email Visibility**: Only extracts emails visible on public profiles or contact info section.
5. **Rate Limiting**: Built-in delays (1.8–3.5s per profile) to mimic human behavior.

---

## 🛠 Tech Stack

- React 18, Axios, SSE (EventSource)
- Node.js, Express, Playwright (Chromium)
- XLSX (multi-sheet Excel), Winston, Helmet

---

*LinkedScraper Pro API 2 — Built for student lead generation*
