import path from 'node:path';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.browsers');
const { chromium, expect } = await import('@playwright/test');
const { parseDocument } = createRequire(import.meta.url)('../dist/document.cjs');
const blocks = parseDocument(await readFile('samples/details.md', 'utf8'));
await mkdir('assets/details', { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1060, height: 800 }, deviceScaleFactor: 1 });
  await page.route('https://preview.test/**', async route => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === '/webview.js' || pathname === '/webview.css') {
      return route.fulfill({ path: path.resolve('dist' + pathname), contentType: pathname.endsWith('.js') ? 'application/javascript' : 'text/css' });
    }
    return route.fulfill({ contentType: 'text/html', body: `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-demo'; style-src https://preview.test 'unsafe-inline'; connect-src 'none'; img-src blob:; font-src 'none';"><link rel="stylesheet" href="/webview.css"></head><body class="vscode-dark" style="--vscode-font-size:14px"><main id="document"></main><script nonce="demo" src="/webview.js"></script></body></html>` });
  });
  await page.addInitScript(() => {
    window.messages = [];
    window.acquireVsCodeApi = () => ({ postMessage: message => window.messages.push(message), getState: () => undefined, setState() {} });
  });
  await page.goto('https://preview.test/');
  await page.waitForFunction(() => window.messages.some(message => message.type === 'ready'));
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), blocks);
  await expect(page.locator('[data-rendered="true"]')).toHaveCount(1);
  await expect(page.locator('table tbody tr')).toHaveCount(4);
  const capture = async name => {
    await page.mouse.move(1050, 790);
    await page.screenshot({ path: `assets/details/${name}.png`, fullPage: name.startsWith('vertical-') });
  };
  await capture('dark');
  await page.getByRole('button', { name: 'More preview options' }).click();
  await page.getByRole('button', { name: 'Light theme', exact: true }).click();
  await page.getByRole('button', { name: 'More preview options' }).click();
  await capture('light');
  await page.getByRole('button', { name: 'More preview options' }).click();
  await page.getByRole('button', { name: 'Dark theme', exact: true }).click();
  await page.getByRole('button', { name: 'More preview options' }).click();
  const card = page.locator('.diagram-card');
  await card.hover();
  await card.getByRole('button', { name: 'More diagram actions' }).click();
  await expect(card.getByRole('menuitem', { name: 'Download as image' })).toBeVisible();
  await page.screenshot({ path: 'assets/details/png-menu.png' });
  await card.getByRole('menuitem', { name: 'Download as image' }).click();
  await page.waitForFunction(() => window.messages.some(message => message.type === 'download'));
  const download = await page.evaluate(() => window.messages.find(message => message.type === 'download'));
  await writeFile('assets/details/diagram-export.png', Buffer.from(download.data, 'base64'));
  await card.getByRole('button', { name: 'More diagram actions' }).click();
  await page.setViewportSize({ width: 1060, height: 900 });
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(await readFile('samples/vertical.md', 'utf8')));
  await expect(page.locator('[data-rendered="true"]')).toHaveCount(1);
  for (const color of ['gray', 'blue', 'green']) {
  await page.getByRole('button', { name: 'More preview options' }).click();
    await page.getByRole('combobox', { name: 'Diagram color' }).selectOption(color);
  await page.getByRole('button', { name: 'More preview options' }).click();
    await expect(page.locator('.diagram-card svg.flowchart')).toBeVisible();
    await capture('vertical-' + color);
  }
  console.log('Captured dark/light diagrams and tables, PNG menu, and actual PNG export.');
} finally {
  await browser.close();
}
