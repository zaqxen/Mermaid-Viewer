import path from 'node:path';
import { readFile } from 'node:fs/promises';
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.browsers');
const { chromium } = await import('@playwright/test');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 256, height: 256 }, deviceScaleFactor: 1 });
  await page.setContent(`<style>body{margin:0;background:transparent}</style>${await readFile('assets/icon.svg', 'utf8')}`);
  await page.screenshot({ path: 'assets/icon.png', omitBackground: true });
} finally { await browser.close(); }
