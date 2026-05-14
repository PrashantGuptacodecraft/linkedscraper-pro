// ============================================================
//  LinkedScraper Pro — Frontend API Service  (API 2)
//  File: frontend/src/api.js
// ============================================================

import axios from "axios";
const BASE = "/api";

const API_ORIGIN =
  process.env.REACT_APP_API_ORIGIN ||
  (typeof window !== "undefined" && window.location.port === "3000"
    ? "http://localhost:5001"
    : typeof window !== "undefined"
      ? window.location.origin
      : "");

export const linkedinLogin  = (email, password) => axios.post(`${BASE}/linkedin/login`, { email, password });
export const linkedinLogout = () => axios.post(`${BASE}/linkedin/logout`);
export const startScrape    = (config) => axios.post(`${BASE}/linkedin/scrape`, config);
export const stopScrape     = () => axios.post(`${BASE}/linkedin/stop`);
export const getState       = () => axios.get(`${BASE}/linkedin/state`);

export const exportCSV      = (profiles) => axios.post(`${BASE}/export/csv`,      { profiles });
export const exportExcel    = (profiles) => axios.post(`${BASE}/export/excel`,    { profiles });
export const exportJSON     = (profiles) => axios.post(`${BASE}/export/json`,     { profiles });
export const getAnalytics   = (profiles) => axios.post(`${BASE}/export/analytics`,{ profiles });

export const resolveDownloadUrl = (downloadUrl) => {
  if (!downloadUrl) return "";
  if (/^https?:\/\//i.test(downloadUrl)) return downloadUrl;
  return `${API_ORIGIN}${downloadUrl.startsWith("/") ? downloadUrl : `/${downloadUrl}`}`;
};

export const createSSEConnection = (onMessage) => {
  const es = new EventSource("/api/linkedin/stream");
  es.onmessage = (e) => { try { onMessage(JSON.parse(e.data)); } catch {} };
  es.onerror   = () => es.close();
  return es;
};
