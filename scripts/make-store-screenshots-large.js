#!/usr/bin/env node
// Creates the large-screen screenshots for Google Play from the real interface, with demo data and a fixed date,
// in English and German: tablet, foldable (1:1, 4:3, 10:16), Chromebook/desktop and Android XR.
// Output: store/screenshots-large/<locale>/<device>/*.png
//
// The sizes follow the Play Console requirements (https://developer.android.com/google/play/requirements/screenshots-android-cli):
//   tablet        2560 x 1600 (16:10)       7-inch and 10-inch tablet section
//   foldable-1x1  2106 x 2106 (1:1)         foldable section (unfolded inner display)
//   foldable-4x3  2688 x 2016 (4:3)         foldable section (unfolded inner display, landscape)
//   foldable-10x16 1260 x 2016 (10:16)      foldable section (folded outer display, portrait)
//   desktop       1920 x 1080 (16:9)        Chromebook and desktop section
//   xr            3840 x 2400 (8:5)         Android XR section
//
// Needs puppeteer-core and a Chrome/Chromium (the phone script make-store-screenshots.js works the same way):
//   npm install --no-save puppeteer-core
//   CHROME_PATH=/usr/bin/chromium node scripts/make-store-screenshots-large.js
//   optional: CHROME_ARGS="--flag1 --flag2", DEVICES=tablet,xr (only these devices)
'use strict';
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const puppeteer = require('puppeteer-core');

const root = path.join(__dirname, '..');
const OUT = path.join(root, 'store', 'screenshots-large');
const CHROME = process.env.CHROME_PATH || '/usr/bin/chromium';
const EXTRA_ARGS = (process.env.CHROME_ARGS || '').split(/\s+/).filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const demo = (grandma, work) => [
  { id: 'a', kind: 'birthday', name: 'Lena Weber', month: 11, day: 16, year: 1994 },
  { id: 'b', kind: 'wedding', name: 'Anna & Paul', month: 11, day: 21, year: 2005 },
  { id: 'c', kind: 'birthday', name: grandma, month: 12, day: 24, year: 1948 },
  { id: 'd', kind: 'nameday', name: 'Martin Keller', month: 11, day: 11, year: 0 },
  { id: 'e', kind: 'other', name: work, month: 3, day: 1, year: 2016 },
];
const LOCALES = [
  { lang: 'en', dir: 'en-US', entries: demo('Grandma Erna', 'First day at work') },
  { lang: 'de', dir: 'de-DE', entries: demo('Oma Erna', 'Erster Arbeitstag') },
];

// CSS viewport x device scale factor = output size in pixels
const DEVICES = [
  { name: 'tablet', w: 1280, h: 800, dsf: 2, shots: ['overview', 'carnival', 'editor', 'settings'] },
  { name: 'foldable-1x1', w: 1053, h: 1053, dsf: 2, shots: ['overview', 'editor'] },
  { name: 'foldable-4x3', w: 1344, h: 1008, dsf: 2, shots: ['overview', 'settings'] },
  { name: 'foldable-10x16', w: 630, h: 1008, dsf: 2, shots: ['overview', 'carnival'] },
  { name: 'desktop', w: 1280, h: 720, dsf: 1.5, shots: ['overview', 'carnival', 'editor', 'settings'] },
  { name: 'xr', w: 1280, h: 800, dsf: 3, shots: ['overview', 'carnival', 'editor', 'settings'] },
];

async function open(browser, loc, dev, fixedIso) {
  const page = await browser.newPage();
  await page.setViewport({ width: dev.w, height: dev.h, deviceScaleFactor: dev.dsf });
  // a fixed "now", so that the screenshots always show the same days
  await page.evaluateOnNewDocument((iso) => {
    const fixed = new Date(iso).getTime();
    const RealDate = Date;
    class FakeDate extends RealDate {
      constructor(...a) { if (a.length === 0) super(fixed + performance.now()); else super(...a); }
      static now() { return fixed + performance.now(); }
    }
    window.Date = FakeDate;
  }, fixedIso);
  await page.goto(pathToFileURL(path.join(root, 'src', 'index.html')).href);
  await sleep(500);
  await page.evaluate((entries, lang) => {
    mock.entries = entries.map((e) => ({ ...e }));
    state.entries = mock.entries.slice();
    state.settings.language = lang;
    state.settings.warn_days = 7;
    applyI18n(); renderOverview(); renderManage(); renderSettings();
  }, loc.entries, loc.lang);
  await sleep(300);
  return page;
}

const NORMAL = '2026-11-15T10:30:00';
const CARNIVAL = '2026-11-11T11:11:10'; // 11 Nov, 11:11

const SHOTS = {
  overview: { file: '1-overview.png', iso: NORMAL, run: async (page) => { await sleep(900); } },
  carnival: { file: '2-carnival.png', iso: CARNIVAL, run: async (page) => { await sleep(1200); } },
  editor: {
    file: '3-editor.png', iso: NORMAL,
    run: async (page) => {
      await page.click('#btn-manage'); await sleep(300);
      await page.type('#f-name', 'Maria Muster'); await page.type('#f-day', '3');
      await page.type('#f-month', '5'); await page.type('#f-year', '1985');
      await page.evaluate(() => window.scrollTo(0, 0)); await sleep(200);
    },
  },
  settings: {
    file: '4-settings.png', iso: NORMAL,
    run: async (page) => {
      await page.click('#btn-settings'); await sleep(300);
      await page.evaluate(() => window.scrollTo(0, 0)); await sleep(200);
      await page.evaluate(() => document.querySelector('#set-banner').closest('.panel').scrollIntoView({ block: 'start' }));
      await sleep(250);
    },
  },
};

(async () => {
  const only = (process.env.DEVICES || '').split(',').map((s) => s.trim()).filter(Boolean);
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    args: ['--no-sandbox', '--allow-file-access-from-files', ...EXTRA_ARGS],
  });
  for (const loc of LOCALES) {
    for (const dev of DEVICES) {
      if (only.length && !only.includes(dev.name)) continue;
      const dir = path.join(OUT, loc.dir, dev.name);
      fs.mkdirSync(dir, { recursive: true });
      for (const key of dev.shots) {
        const shot = SHOTS[key];
        const page = await open(browser, loc, dev, shot.iso);
        await shot.run(page);
        await page.screenshot({ path: path.join(dir, shot.file) });
        await page.close();
      }
    }
  }
  await browser.close();
  console.log('Screenshots written to ' + OUT);
})().catch((e) => { console.error(e); process.exit(1); });
