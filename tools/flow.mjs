/**
 * End-to-end flow checks against the built app.
 * Usage: node tools/flow.mjs [baseUrl]
 */
import puppeteer from 'puppeteer-core';

const BASE = process.argv[2] ?? 'http://127.0.0.1:4180';
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/chromium',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.setBypassServiceWorker(true);
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

const text = () => page.evaluate(() => document.body.innerText);
const clickText = async (label, tag = 'button', root = 'body') => {
  const clicked = await page.evaluate(
    (label, tag, root) => {
      const scope = document.querySelector(root) ?? document.body;
      const nodes = [...scope.querySelectorAll(tag)];
      const el = nodes.find((n) => (n.textContent ?? '').trim().toLowerCase() === label.toLowerCase());
      if (!el) return false;
      el.click();
      return true;
    },
    label,
    tag,
    root,
  );
  await new Promise((r) => setTimeout(r, 350));
  return clicked;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// 1. Splash → welcome
await page.goto(`${BASE}/`, { waitUntil: 'load' });
await wait(2400);
check('splash redirects to welcome', page.url().endsWith('/welcome'), page.url());

// 2. Signup validation
await page.goto(`${BASE}/signup`, { waitUntil: 'load' });
await clickText('Create account');
await wait(200);
const errCount = await page.evaluate(() => document.querySelectorAll('.field--error').length);
check('signup blocks empty submit with 4 field errors', errCount === 4, `errors=${errCount}`);

// 3. Fill signup
await page.type('input[autocomplete="name"]', 'Danjuma Adamu');
await page.type('input[autocomplete="tel-national"]', '8012345678');
await page.type('input[autocomplete="email"]', 'dan****@gmail.com'.replace(/\*/g, 'x'));
await page.type('input[autocomplete="new-password"]', 'Password12');
await clickText('Create account');
await wait(400);
check('valid signup reaches phone verification', page.url().includes('/verify-phone'), page.url());

// 4. OTP
const cells = await page.$$('.otp__cell');
await cells[0].type('123456');
await wait(500);
check('6-digit code completes verification', page.url().includes('/home'), page.url());
const homeText = await text();
check('home greets the signed-up client', homeText.includes('Name it, Danjuma'), homeText.slice(0, 60));

// 5. Home → Sabi
await clickText('Find my person', 'a');
await wait(500);
check('AI card opens Sabi', page.url().includes('/sabi'), page.url());
await page.type('input[aria-label="Message Sabi"]', 'I need a painter for my flat');
await page.keyboard.press('Enter');
await wait(1600);
const sabiText = await text();
check('Sabi replies with a matched provider', sabiText.includes('Damilola Oniru'), sabiText.slice(-160));

// 6. Provider profile → request
await page.goto(`${BASE}/provider/ibukun-israel`, { waitUntil: 'load' });
const profileText = await text();
check('profile shows about, specialties and portfolio', profileText.includes('AutoCAD') && profileText.includes('Portfolio'));
await clickText('Request service');
await wait(300);
const sheetOpen = await page.evaluate(() => Boolean(document.querySelector('[role="dialog"]')));
check('request sheet opens', sheetOpen);
await page.type('#note', 'Two-bedroom living room refresh');
const sentInDialog = await clickText('Send request', 'button', '[role="dialog"]');
check('sheet sends the request', sentInDialog);
await wait(400);
await wait(500);
const afterRequest = await text();
check('request confirmation toast', afterRequest.includes('Request sent to Ibukun Israel'));
await clickText('My Jobs');
await wait(400);
const jobsText = await text();
check('request lands in My Jobs', jobsText.includes('Two-bedroom living room refresh'), jobsText.slice(0, 120));

// 7. Login validation + success
await page.goto(`${BASE}/login`, { waitUntil: 'load' });
const idField = await page.$('input[autocomplete="username"]');
await idField.click({ clickCount: 3 });
await page.keyboard.press('Backspace');
await clickText('Log in');
await wait(200);
const loginErrors = await page.evaluate(() => document.querySelectorAll('.field--error').length);
check('login blocks empty submit', loginErrors === 2, `errors=${loginErrors}`);
await page.type('input[autocomplete="username"]', 'danxxx@gmail.com');
await page.type('input[autocomplete="current-password"]', 'Password12');
await clickText('Log in');
await wait(400);
check('login reaches home', page.url().includes('/home'), page.url());

// 8. Password recovery
await page.goto(`${BASE}/forgot-password`, { waitUntil: 'load' });
await page.type('input[autocomplete="username"]', 'danxxx@gmail.com');
await clickText('Send recovery code');
await wait(400);
check('recovery code screen', page.url().includes('/verify-recovery'), page.url());
const recoveryText = await text();
check('masked identifier shown', recoveryText.includes('danxxx@gmail.com') || recoveryText.includes('dan'), recoveryText.slice(0, 120));
const rcells = await page.$$('.otp__cell');
await rcells[0].type('654321');
await wait(500);
check('code advances to reset password', page.url().includes('/reset-password'), page.url());
await page.type('input[autocomplete="new-password"]', 'NewPass123');
const allNew = await page.$$('input[autocomplete="new-password"]');
await allNew[1].type('NewPass123');
await clickText('Update password');
await wait(500);
check('password update returns to login', page.url().includes('/login'), page.url());

// 9. PWA manifest + service worker
const manifest = await page.evaluate(async () => {
  const link = document.querySelector('link[rel="manifest"]');
  if (!link) return null;
  const res = await fetch(link.getAttribute('href'));
  const json = await res.json();
  return { name: json.name, display: json.display, icons: json.icons.length, start: json.start_url };
});
check('web manifest served', Boolean(manifest && manifest.display === 'standalone'), JSON.stringify(manifest));

const sw = await page.evaluate(async () => {
  const reg = await navigator.serviceWorker.getRegistration();
  return Boolean(reg);
});
check('service worker registered', sw);

check('no console/page errors during flows', errors.length === 0, errors.slice(0, 3).join(' | '));

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
