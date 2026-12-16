/**
 * Visual + geometry QA against the Figma frames.
 * Usage: node tools/qa.mjs [baseUrl]
 */
import puppeteer from 'puppeteer-core';
import { mkdir, writeFile } from 'node:fs/promises';

const BASE = process.argv[2] ?? 'http://127.0.0.1:4173';
const OUT = new URL('../qa/', import.meta.url).pathname;

const SHOTS = [
  { name: '01-splash', path: '/', delay: 250, fullPage: false },
  { name: '02-welcome', path: '/welcome', delay: 400 },
  { name: '03-signup', path: '/signup', delay: 400 },
  { name: '04-verify-phone', path: '/verify-phone', delay: 400 },
  { name: '05-login', path: '/login', delay: 400 },
  { name: '06a-forgot', path: '/forgot-password', delay: 400 },
  { name: '06b-recovery', path: '/verify-recovery', delay: 400 },
  { name: '06c-reset', path: '/reset-password', delay: 400 },
  { name: '07-home', path: '/home', delay: 700, staticChrome: true },
  { name: '08-sabi', path: '/sabi', delay: 700, fullPage: false },
  { name: '09-provider', path: '/provider/ibukun-israel', delay: 700, staticChrome: true },
];

const DESKTOP = [
  { name: 'd01-welcome', path: '/welcome' },
  { name: 'd02-login', path: '/login' },
  { name: 'd03-signup', path: '/signup' },
  { name: 'd04-home', path: '/home' },
  { name: 'd05-sabi', path: '/sabi' },
  { name: 'd06-provider', path: '/provider/ibukun-israel' },
];

const PROBES = {
  '02-welcome': ['.welcome__logo', '.welcome__title', '.welcome__sub', '.welcome__hero', '.welcome__actions'],
  '03-signup': ['.auth__logo', '.signup__title', '.signup__sub', '.signup__form', '.signup__terms', '.signup__footer'],
  '04-verify-phone': ['.verify__title', '.verify__sub', '.otp', '.verify__resend', '.verify__cta', '.verify__edit'],
  '05-login': ['.auth__logo', '.login__title', '.login__sub', '.login__form', '.login__forgot', '.login__passkey', '.login__signup'],
  '06a-forgot': ['.reset__title', '.reset__sub', '.reset__field', '.reset__cta'],
  '06c-reset': ['.reset__title', '.reset__sub', '.reset__field', '.reset__cta--wide'],
  '07-home': ['.home__header', '.home__greeting', '.location-pill', '.home__search', '.aicard', '.catgrid', '.rail', '.fcard', '.fcard__rate', '.fcard__foot .btn', '.passcard'],
  '08-sabi': ['.sabi__head', '.sabi__thread', '.bubble', '.sabi__result', '.sabi__composer-inner'],
  '09-provider': ['.profile__head', '.profile__avatar', '.profile__name', '.profile__pill', '.profile__trade', '.profile__h2', '.profile__h3', '.profile__chips', '.profile__portfolio', '.profile__service-rate'],
  'd01-welcome': ['.welcome__title', '.welcome__sub', '.welcome__hero', '.welcome__actions'],
  'd02-login': ['.authsplit', '.auth-main__inner', '.login__title', '.login__cta'],
  'd04-home': ['.appheader', '.home', '.home__main', '.home__aside', '.catgrid', '.rail', '.fcard', '.rail .pcard', '.rail .pcard:nth-child(2)'],
  'd05-sabi': ['.sabi__head', '.sabi__thread', '.sabi__composer-inner'],
  'd06-provider': ['.profile', '.profile__head', '.profile__main', '.profile__aside', '.profile__aside-rate'],
};

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/chromium',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});

await mkdir(OUT, { recursive: true });

const report = [];

async function capture(list, viewport) {
  for (const shot of list) {
    const page = await browser.newPage();
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(String(err)));
    await page.setViewport({ ...viewport, deviceScaleFactor: 2, hasTouch: viewport.isMobile });
    await page.setBypassServiceWorker(true);
    await page.goto(`${BASE}${shot.path}`, { waitUntil: 'load', timeout: 25000 });
    await new Promise((r) => setTimeout(r, shot.delay ?? 500));

    if (shot.staticChrome) {
      // The bottom navigation is fixed in the running app; for a full-page
      // review capture it is laid out at the end of the page (as in Figma).
      await page.addStyleTag({
        content: '.appnav--bar{position:static!important}.appshell--nav{padding-bottom:0!important}',
      });
      await new Promise((r) => setTimeout(r, 150));
    }

    await page.screenshot({
      path: `${OUT}${shot.name}.png`,
      fullPage: shot.fullPage !== false,
    });

    const metrics = await page.evaluate((selectors) => {
      const boxes = {};
      for (const selector of selectors) {
        const el = document.querySelector(selector);
        if (!el) {
          boxes[selector] = null;
          continue;
        }
        const rect = el.getBoundingClientRect();
        boxes[selector] = {
          x: Math.round(rect.x * 10) / 10,
          y: Math.round((rect.y + window.scrollY) * 10) / 10,
          w: Math.round(rect.width * 10) / 10,
          h: Math.round(rect.height * 10) / 10,
        };
      }
      const clipped = [];
      for (const el of document.querySelectorAll('h1,h2,h3,h4,p,span,a,button,strong')) {
        const style = getComputedStyle(el);
        if (style.overflow !== 'hidden' && style.overflowY !== 'hidden') continue;
        if (el.scrollHeight > el.clientHeight + 2) {
          clipped.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 28)}`);
        }
      }

      const brokenImages = [...document.images]
        .filter((img) => img.getAttribute('src') && img.naturalWidth === 0)
        .map((img) => img.getAttribute('src'));

      return {
        boxes,
        clipped: clipped.slice(0, 6),
        brokenImages,
        docHeight: Math.round(document.documentElement.scrollHeight),
        docWidth: Math.round(document.documentElement.scrollWidth),
        fontLoaded: document.fonts ? document.fonts.check('600 16px "Plus Jakarta Sans"') : null,
      };
    }, PROBES[shot.name] ?? []);

    report.push({ shot: shot.name, path: shot.path, errors, ...metrics });
    await page.close();
  }
}

await capture(SHOTS, { width: 390, height: 844, isMobile: true });
await capture(DESKTOP, { width: 1440, height: 900, isMobile: false });

await browser.close();
await writeFile(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    report.map((r) => ({ shot: r.shot, errors: r.errors.length, docH: r.docHeight, docW: r.docWidth })),
    null,
    0,
  ),
);
