// ============================================================
//  LinkedScraper Pro — LinkedIn Scraper Service  (API 2)
//  File: backend/src/linkedin/linkedinService.js
//  Scrapes: 2024/2025 Grad Student Profiles → Email + Phone
// ============================================================

const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const logger = require("../utils/logger");

let browser = null;
let context = null;
let page    = null;
let isAuthenticated = false;

// ── SCRAPE SESSION STATE ──────────────────────────────────────
let sessionState = {
  isRunning:    false,
  totalFound:   0,
  totalScraped: 0,
  profiles:     [],
  errors:       [],
  startTime:    null,
  currentPage:  0,
};

function getState() { return { ...sessionState, isAuthenticated }; }

function canScrape() {
  return Boolean(isBrowserAlive() && isContextAlive() && isPageAlive(page) && isAuthenticated);
}

function resolveChromiumExecutable() {
  const candidates = [
    process.env.CHROMIUM_EXECUTABLE_PATH,
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ].filter(Boolean);

  return candidates.find(candidate => fs.existsSync(candidate)) || null;
}

const LINKEDIN_LOGIN_URLS = [
  "https://www.linkedin.com/login",
  "https://www.linkedin.com/checkpoint/lg/sign-in-another-account",
];

const LOGIN_USER_SELECTORS = [
  "#username",
  'input[name="session_key"]',
  'input[autocomplete="username"]',
];

const LOGIN_PASSWORD_SELECTORS = [
  "#password",
  'input[name="session_password"]',
  'input[autocomplete="current-password"]',
];

const LOGIN_SUBMIT_SELECTORS = [
  '[data-litms-control-urn="login-submit"]',
  'button[type="submit"]',
];

function isAuthenticatedUrl(url) {
  return /linkedin\.com\/(feed|mynetwork|jobs)/i.test(url);
}

function isSignInAnotherAccountUrl(url) {
  return /linkedin\.com\/checkpoint\/lg\/sign-in-another-account/i.test(url);
}

function isChallengeUrl(url) {
  return /linkedin\.com\/challenge/i.test(url) || (/linkedin\.com\/checkpoint/i.test(url) && !isSignInAnotherAccountUrl(url));
}

function isHeadlessMode() {
  return String(process.env.HEADLESS).toLowerCase() !== "false";
}

function isBrowserAlive() {
  return browser && browser.isConnected && browser.isConnected();
}

function isContextAlive() {
  return context && !context.isClosed();
}

function isPageAlive(pg) {
  return pg && !pg.isClosed();
}

async function createContext() {
  context = await browser.newContext({
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
    viewport: { width: 1366, height: 768 },
    locale: "en-US",
    timezoneId: "America/New_York",
    extraHTTPHeaders: { "Accept-Language": "en-US,en;q=0.9" },
  });
  await context.route("**/*.{png,jpg,jpeg,gif,svg,woff,woff2,ttf}", r => r.abort());
  return context;
}

async function createPage(pgContext) {
  page = await pgContext.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => false });
    window.chrome = { runtime: {} };
  });
  return page;
}

async function ensureBrowserAndPage() {
  if (!isBrowserAlive()) {
    await launchBrowser();
    return;
  }
  if (!isContextAlive()) {
    await createContext();
  }
  if (!isPageAlive(page)) {
    await createPage(context);
  }
}

async function findVisibleSelector(pg, selectors) {
  for (const selector of selectors) {
    const visible = await pg.locator(selector).first().isVisible().catch(() => false);
    if (visible) return selector;
  }
  return null;
}

async function waitForAnySelectorOrKnownUrl(pg, selectors, timeout = 15000) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeout) {
    if (!isPageAlive(pg)) return null;
    const selector = await findVisibleSelector(pg, selectors);
    if (selector) return selector;

    const currentUrl = pg.url();
    if (isAuthenticatedUrl(currentUrl) || isChallengeUrl(currentUrl)) return null;

    await pg.waitForTimeout(500).catch(() => null);
  }

  return null;
}

async function waitForManualChallengeResolution(pg, timeout = 180000) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeout) {
    if (!isPageAlive(pg)) break;
    const currentUrl = pg.url();
    if (isAuthenticatedUrl(currentUrl)) {
      isAuthenticated = true;
      logger.info("LinkedIn challenge resolved manually");
      return { success: true, message: "Login successful after manual verification" };
    }

    if (!isChallengeUrl(currentUrl) && !/linkedin\.com\/login/i.test(currentUrl)) {
      const title = await pg.title().catch(() => "Unknown page");
      return { success: false, message: `LinkedIn opened an unexpected page during verification: ${title} (${currentUrl})` };
    }

    await pg.waitForTimeout(1000).catch(() => null);
  }

  return { success: false, message: "Manual verification did not finish in time. Complete the challenge in the open browser, then try Login again." };
}

// ── Launch Browser ────────────────────────────────────────────
async function launchBrowser(headless = isHeadlessMode()) {
  const executablePath = resolveChromiumExecutable();
  const launchOptions = {
    headless,
    slowMo: 120,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-blink-features=AutomationControlled",
      "--disable-infobars",
    ],
  };

  if (executablePath) launchOptions.executablePath = executablePath;

  browser = await chromium.launch(launchOptions);
  await createContext();
  await createPage(context);
  const browserName = executablePath ? path.basename(executablePath) : "Playwright bundled browser";
  logger.info(`Browser launched (stealth mode) using ${browserName}`);
}

// ── STEP 1: Login LinkedIn ────────────────────────────────────
async function loginLinkedIn(email, password) {
  try {
    await ensureBrowserAndPage();
    logger.info(`LinkedIn login: ${email}`);

    let usernameSelector = null;
    for (const loginUrl of LINKEDIN_LOGIN_URLS) {
      await page.goto(loginUrl, { waitUntil: "domcontentloaded", timeout: 20000 });
      await page.waitForTimeout(1000 + Math.random() * 500);

      if (isAuthenticatedUrl(page.url()) || isChallengeUrl(page.url())) break;

      usernameSelector = await waitForAnySelectorOrKnownUrl(page, LOGIN_USER_SELECTORS, 8000);
      if (usernameSelector) break;
    }

    if (isAuthenticatedUrl(page.url())) {
      isAuthenticated = true;
      logger.info("âœ… LinkedIn login successful");
      return { success: true, message: "Already logged in" };
    }

    if (isChallengeUrl(page.url())) {
      isAuthenticated = false;
      if (!isHeadlessMode()) {
        return await waitForManualChallengeResolution(page);
      }
      return { success: false, message: "2FA/CAPTCHA triggered. Set HEADLESS=false in config/.env to handle manually." };
    }

    if (!usernameSelector) {
      const title = await page.title().catch(() => "Unknown page");
      isAuthenticated = false;
      return { success: false, message: `LinkedIn login form not found. Page: ${title} (${page.url()})` };
    }

    const passwordSelector = await waitForAnySelectorOrKnownUrl(page, LOGIN_PASSWORD_SELECTORS, 5000);
    if (!passwordSelector) {
      isAuthenticated = false;
      return { success: false, message: `LinkedIn password field not found (${page.url()})` };
    }

    await page.fill(usernameSelector, email, { delay: 80 });
    await page.waitForTimeout(500);
    await page.fill(passwordSelector, password, { delay: 70 });
    await page.waitForTimeout(600);

    const submitSelector = await findVisibleSelector(page, LOGIN_SUBMIT_SELECTORS) || 'button[type="submit"]';
    await page.click(submitSelector);

    try {
      await page.waitForURL(
        url => isAuthenticatedUrl(url.toString()) || isChallengeUrl(url.toString()) || /linkedin\.com\/login/i.test(url.toString()),
        { timeout: 18000 }
      );
    } catch {
      await page.waitForTimeout(2500);
    }

    const url = page.url();
    if (url.includes("feed") || url.includes("mynetwork") || url.includes("jobs")) {
      isAuthenticated = true;
      logger.info("✅ LinkedIn login successful");
      return { success: true, message: "Login successful" };
    }
    if (url.includes("checkpoint") || url.includes("challenge")) {
      isAuthenticated = false;
      if (!isHeadlessMode()) {
        return await waitForManualChallengeResolution(page);
      }
      return { success: false, message: "2FA/CAPTCHA triggered. Set headless=false to handle manually." };
    }
    const loginError =
      (await page.locator('[role="alert"], #error-for-password, #error-for-username, .form__label--error').first().textContent().catch(() => ""))?.trim();
    isAuthenticated = false;
    return { success: false, message: loginError || `Login failed. Current page: ${url}` };
  } catch (err) {
    isAuthenticated = false;
    logger.error(`Login error: ${err.message}`);
    return { success: false, message: err.message };
  }
}

// ── STEP 2: Search Student Profiles ──────────────────────────
async function searchStudentProfiles({ graduationYears = ["2024","2025"], maxProfiles = 100, keywords = "", location = "", university = "", degree = "", onProgress }) {
  if (!canScrape()) {
    return { success: false, profiles: sessionState.profiles, message: "LinkedIn session not ready. Please log in first." };
  }

  sessionState = { isRunning: true, totalFound: 0, totalScraped: 0, profiles: [], errors: [], startTime: Date.now(), currentPage: 0 };

  try {
    const yearFilter = graduationYears.join(" OR ");
    const searchQuery = buildSearchQuery({ yearFilter, keywords, location, university, degree });
    const searchUrl   = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(searchQuery)}&origin=GLOBAL_SEARCH_HEADER`;

    logger.info(`Searching: ${searchQuery}`);
    await page.goto(searchUrl, { waitUntil: "domcontentloaded", timeout: 20000 });
    await page.waitForTimeout(2500);

    let pageNum = 1;
    while (sessionState.profiles.length < maxProfiles && sessionState.isRunning) {
      sessionState.currentPage = pageNum;

      // Get profile cards on current search page
      const profileLinks = await extractProfileLinksFromSearch();
      sessionState.totalFound += profileLinks.length;
      logger.info(`Page ${pageNum}: Found ${profileLinks.length} profile links`);

      // Visit each profile and extract data
      for (const profileUrl of profileLinks) {
        if (sessionState.profiles.length >= maxProfiles || !sessionState.isRunning) break;
        const profile = await scrapeProfilePage(profileUrl, graduationYears);
        if (profile) {
          sessionState.profiles.push(profile);
          sessionState.totalScraped++;
          if (onProgress) onProgress({ ...sessionState, latest: profile });
          logger.info(`[${sessionState.totalScraped}/${maxProfiles}] Scraped: ${profile.name}`);
        }
        await humanDelay(1800, 3200);
      }

      // Go to next search results page
      const nextBtn = await page.$('[aria-label="Next"]');
      if (!nextBtn) { logger.info("No more search pages"); break; }
      await nextBtn.click();
      await page.waitForTimeout(2000 + Math.random() * 1000);
      pageNum++;
    }

    sessionState.isRunning = false;
    return { success: true, profiles: sessionState.profiles, total: sessionState.totalScraped };
  } catch (err) {
    sessionState.isRunning = false;
    logger.error(`Scrape error: ${err.message}`);
    return { success: false, profiles: sessionState.profiles, message: err.message };
  }
}

// ── Build Search Query ────────────────────────────────────────
function buildSearchQuery({ yearFilter, keywords, location, university, degree }) {
  const parts = [];
  if (keywords)    parts.push(keywords);
  if (university)  parts.push(university);
  if (degree)      parts.push(degree);
  parts.push(`(${yearFilter})`);   // graduation years
  parts.push("student OR graduate OR alumni");
  if (location)    parts.push(location);
  return parts.join(" ");
}

// ── Extract Profile URLs from Search Results ──────────────────
async function extractProfileLinksFromSearch() {
  return await page.evaluate(() => {
    const links = [];
    document.querySelectorAll('a[href*="/in/"]').forEach(a => {
      const href = a.href.split("?")[0];
      if (href.includes("/in/") && !links.includes(href) && !href.includes("/search/")) {
        links.push(href);
      }
    });
    return [...new Set(links)].slice(0, 10);
  });
}

// ── Scrape Individual Profile Page ───────────────────────────
async function scrapeProfilePage(profileUrl, graduationYears) {
  try {
    const profilePage = await context.newPage();
    await profilePage.goto(profileUrl, { waitUntil: "domcontentloaded", timeout: 15000 });
    await profilePage.waitForTimeout(1500);

    const data = await profilePage.evaluate((years) => {
      const getText = (sel) => { const el = document.querySelector(sel); return el ? el.innerText.trim() : ""; };
      const getAllText = (sel) => [...document.querySelectorAll(sel)].map(e => e.innerText.trim()).join(" | ");

      const fullText  = document.body.innerText;
      const emailRx   = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g;
      const phoneRx   = /(\+?\d[\d\s\-().]{7,}\d)/g;

      const emails = [...new Set((fullText.match(emailRx) || []).filter(e => !e.includes("linkedin.com")))];
      const phones = [...new Set((fullText.match(phoneRx) || []).filter(p => p.replace(/\D/g,"").length >= 10))];

      // Detect graduation year from profile text
      const yearMatches = fullText.match(/20(2[0-9])/g) || [];
      const gradYear = yearMatches.find(y => years.includes(y)) || "Unknown";

      return {
        name:        getText('h1') || getText('.text-heading-xlarge'),
        headline:    getText('.text-body-medium.break-words') || getText('[data-generated-suggestion-target]'),
        location:    getText('.text-body-small.inline.t-black--light.break-words'),
        profileUrl,
        email:       emails[0] || "",
        allEmails:   emails,
        phone:       phones[0] || "",
        allPhones:   phones,
        gradYear,
        university:  getAllText('.education__item .t-bold span') || "",
        degree:      getAllText('.education__item .t-14.t-normal span') || "",
        skills:      getAllText('.skill-categories-expandable-content li') || "",
        connections: getText('.t-bold.distance-badge__text') || "",
        about:       getText('#about ~ div .display-flex span') || "",
        scrapedAt:   new Date().toISOString(),
      };
    }, graduationYears);

    // Also check contact info modal
    const contactEmail = await scrapeContactInfo(profilePage, profileUrl);
    if (contactEmail) { data.email = contactEmail; if (!data.allEmails.includes(contactEmail)) data.allEmails.unshift(contactEmail); }

    await profilePage.close();
    if (!data.name) return null;
    return data;
  } catch (err) {
    logger.warn(`Failed to scrape ${profileUrl}: ${err.message}`);
    return null;
  }
}

// ── Scrape Contact Info Modal ─────────────────────────────────
async function scrapeContactInfo(pg, profileUrl) {
  try {
    await pg.goto(`${profileUrl.split("?")[0]}overlay/contact-info/`, { waitUntil: "domcontentloaded", timeout: 10000 });
    await pg.waitForTimeout(1200);
    const contactText = await pg.evaluate(() => document.body.innerText);
    const emailRx = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g;
    const found = (contactText.match(emailRx) || []).filter(e => !e.includes("linkedin.com"));
    return found[0] || null;
  } catch { return null; }
}

// ── Stop Scraping ─────────────────────────────────────────────
function stopScraping() {
  sessionState.isRunning = false;
  logger.info("Scraping stopped by user");
  return { success: true, message: "Stopped", collected: sessionState.totalScraped };
}

// ── Close Browser ─────────────────────────────────────────────
async function closeBrowser() {
  if (browser) { await browser.close(); browser = null; context = null; page = null; }
  isAuthenticated = false;
  logger.info("Browser closed");
}

// ── Human-like Delay ──────────────────────────────────────────
function humanDelay(min = 1500, max = 3000) {
  return new Promise(r => setTimeout(r, min + Math.random() * (max - min)));
}

module.exports = { loginLinkedIn, searchStudentProfiles, stopScraping, closeBrowser, getState, canScrape };
