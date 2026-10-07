/**
 * AdForge Visual QA Screenshot Sweep — Architect Bypass
 * 375px mobile-only, per Atomic Standard Protocol
 * Uses ?qa=architect URL param to fire loginAsArchitect() and skip Firebase auth
 */
import { chromium } from '@playwright/test';
import { mkdir } from 'fs/promises';

// Output dir: override via QA_OUT env var or defaults to ./qa-screenshots next to this script
const OUT = process.env.QA_OUT ?? new URL('./qa-screenshots', import.meta.url).pathname;
const BASE_URL = 'http://localhost:3000';
const QA_URL = `${BASE_URL}?qa=architect`;
const VIEWPORT = { width: 375, height: 812 };

await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  headless: true,
});

const page = await browser.newPage();
await page.setViewportSize(VIEWPORT);

const consoleErrors = [];
page.on('console', msg => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', err => consoleErrors.push(`PAGE_ERROR: ${err.message}`));

async function shoot(label, waitMs = 1500) {
  await page.waitForTimeout(waitMs);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${label}.png`, fullPage: true });
  console.log(`✓ ${label}`);
}

// ── 1. SPLASH ─────────────────────────────────────────────────────────────────
await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await shoot('01-splash', 2500);

// ── 2. SKIP INTO LOGIN THEN LET ?qa=architect AUTO-LOGIN ─────────────────────
const skipBtn = page.getByRole('button', { name: /skip initiation/i });
if (await skipBtn.isVisible().catch(() => false)) {
  await skipBtn.click();
  await page.waitForTimeout(800);
}
await shoot('02-login-wall', 800);

// ── 3. NAVIGATE WITH QA BYPASS ───────────────────────────────────────────────
await page.goto(QA_URL, { waitUntil: 'domcontentloaded' });
console.log('QA bypass URL loaded — checking for splash on fresh load...');
await page.waitForTimeout(2000);

// Splash may re-appear on fresh navigation — click through it so Login mounts
const skipBtn2 = page.getByRole('button', { name: /skip initiation/i });
if (await skipBtn2.isVisible().catch(() => false)) {
  console.log('Splash found — clicking SKIP to mount Login and trigger ?qa=architect...');
  await skipBtn2.click();
  await page.waitForTimeout(500);
}

// Login mounts → useEffect sees ?qa=architect → loginAsArchitect() → MAINNAV
await page.waitForTimeout(4000);
await shoot('03-post-architect-login', 1000);

// Check if we're in the app
const bodyText = await page.evaluate(() => document.body.innerText.slice(0, 200));
console.log('Post-login body:', bodyText.replace(/\n+/g, ' ').slice(0, 150));

const allBtns = await page.evaluate(() =>
  Array.from(document.querySelectorAll('button'))
    .filter(b => b.offsetParent !== null)
    .map(b => b.innerText?.trim().slice(0, 50))
    .filter(Boolean)
);
console.log('Visible buttons:', allBtns.slice(0, 15));

// ── 4. MAIN NAV SWEEP ────────────────────────────────────────────────────────
// Nav items are styled divs (not <button>), so match on any clickable element with text
const rooms = [
  { label: 'breadloop',  names: ['BREADLOOP'] },
  { label: 'offerwall',  names: ['OFFERWALL'] },
  { label: 'raffles',    names: ['RAFFLES'] },
  { label: 'crews',      names: ['CREWS'] },
  { label: 'clans',      names: ['CLANS'] },
  { label: 'worldwall',  names: ['WORLDWALL', 'WORLD'] },
  { label: 'profile',    names: ['PROFILE', 'WALLET'] },
  { label: 'referrals',  names: ['REFERRALS'] },
];

// Go back to MAINNAV between each room
const goBackToMainNav = async () => {
  await page.goto(QA_URL, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  const skipAgain = page.getByRole('button', { name: /skip initiation/i });
  if (await skipAgain.isVisible().catch(() => false)) {
    await skipAgain.click();
    await page.waitForTimeout(500);
  }
  await page.waitForTimeout(3000); // let loginAsArchitect fire and MAINNAV render
};

for (const room of rooms) {
  let clicked = false;
  for (const name of room.names) {
    // Match any element (div, button, a) containing this text
    const el = page.locator(`*:has-text("${name}")`).last();
    const vis = await el.isVisible().catch(() => false);
    if (vis) {
      await el.click();
      await page.waitForTimeout(3000);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${OUT}/04-${room.label}-top.png` });
      await page.screenshot({ path: `${OUT}/04-${room.label}-full.png`, fullPage: true });
      console.log(`✓ 04-${room.label}`);
      clicked = true;
      break;
    }
  }
  if (!clicked) {
    console.log(`  — ${room.label}: not found in nav`);
  }
  // Return to MAINNAV for next room
  await goBackToMainNav();
}

// ── 5. MAIN NAV BAR SNAPSHOT ─────────────────────────────────────────────────
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/05-nav-bar.png` });
console.log('✓ 05-nav-bar');

// ── 6. FINAL ROOT-LEVEL VIEW ─────────────────────────────────────────────────
await page.evaluate(() => window.scrollTo(0, 0));
await page.screenshot({ path: `${OUT}/06-final.png`, fullPage: true });
console.log('✓ 06-final');

// ── 7. CONSOLE ERROR REPORT ───────────────────────────────────────────────────
const appErrors = consoleErrors.filter(e =>
  !e.includes('ERR_TUNNEL_CONNECTION_FAILED') &&
  !e.includes('net::ERR_') &&
  !e.includes('Failed to load resource')
);

console.log('\n=== APP-LEVEL CONSOLE ERRORS ===');
if (appErrors.length === 0) {
  console.log('✅ CLEAN — zero app-level JS errors');
} else {
  appErrors.forEach(e => console.log('❌', e));
}
console.log(`Network sandbox errors (expected): ${consoleErrors.length - appErrors.length}`);

await browser.close();
console.log(`\n📸 All screenshots: ${OUT}`);
