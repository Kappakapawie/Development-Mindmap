// Opens the map page in Chromium with the stand-in database, serving the page's own files
// and d3 from this repo instead of the network.
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright');
const { standIn } = require('./stand-in-db.js');

const ROOT = path.join(__dirname, '..', '..');
const ORIGIN = 'https://mindmap.test/';
const D3 = path.join(ROOT, 'node_modules', 'd3', 'dist', 'd3.min.js');

let browser;
async function launch() { browser = browser || await chromium.launch(); return browser; }
async function closeBrowser() { if (browser) await browser.close(); browser = null; }

// `viewer` is who is looking ({ id, canWrite }); `store` is a Map of their private documents,
// shared between pages that are given the same Map.
async function openMap({ events = [], mode = 'ok', clock = false, viewer, store = new Map() } = {}) {
  const b = await launch();
  const context = await b.newContext({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.setDefaultTimeout(5_000);
  const errors = [];
  page.on('pageerror', e => errors.push(e));
  await page.route('**/*', route => {
    const url = route.request().url();
    if (url.startsWith(ORIGIN)) {
      const file = path.join(ROOT, 'page', new URL(url).pathname.slice(1) || 'index.html');
      return route.fulfill({ path: file });
    }
    if (url.includes('cdnjs.cloudflare.com/ajax/libs/d3/')) return route.fulfill({ path: D3, contentType: 'text/javascript' });
    return route.abort();
  });
  if (clock) await page.clock.install();
  await page.exposeFunction('__standInLoad', path => store.has(path) ? store.get(path) : null);
  await page.exposeFunction('__standInSave', (path, body) => { store.set(path, body); });
  await page.addInitScript(standIn, { events, mode, ...(viewer ? { viewer } : {}) });
  await page.goto(ORIGIN + 'index.html');
  return { page, errors, store, close: () => context.close() };
}

module.exports = { openMap, closeBrowser };
