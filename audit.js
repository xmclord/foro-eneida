const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const URL = process.env.URL || 'http://localhost:8000';
const OUT = path.join(__dirname, 'screenshots');
const SLIDES = 8;
const W = 1600, H = 900;

(async () => {
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  for (let i = 1; i <= SLIDES; i++) {
    const url = `${URL}/#/${i - 1}`;
    await page.goto(url, { waitUntil: 'networkidle' });
    // Dismiss start veil if present
    await page.evaluate(() => {
      const v = document.getElementById('startVeil');
      if (v) v.remove();
    });
    // Make sure reveal navigated to the right slide
    await page.evaluate((idx) => {
      if (window.Reveal) window.Reveal.slide(idx, 0);
    }, i - 1);
    await page.waitForTimeout(1200);

    const file = path.join(OUT, `slide-${String(i).padStart(2, '0')}.png`);
    await page.screenshot({ path: file, fullPage: false });
    console.log(`✓ ${file}`);
  }

  await browser.close();
  console.log('\nDone.');
})();
