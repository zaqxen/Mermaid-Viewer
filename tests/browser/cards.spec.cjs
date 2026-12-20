const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { parseDocument } = require('../../dist/document.cjs');
const samplePath = path.resolve('tests/fixtures/mixed-diagrams.md');
const sample = fs.readFileSync(samplePath, 'utf8');
const blocks = parseDocument(sample);
const hash = () => createHash('sha256').update(fs.readFileSync(samplePath)).digest('hex');
async function setup(page, fontSize = 14) {
  await page.route('https://preview.test/**', async route => {
    const url = new URL(route.request().url());
    if (url.pathname === '/webview.js') return route.fulfill({ path: path.resolve('dist/webview.js'), contentType: 'application/javascript' });
    if (url.pathname === '/webview.css') return route.fulfill({ path: path.resolve('dist/webview.css'), contentType: 'text/css' });
    return route.fulfill({ contentType: 'text/html', body: `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-test'; style-src https://preview.test 'unsafe-inline'; connect-src 'none'; img-src blob: https: http:; font-src 'none';"><link rel="stylesheet" href="/webview.css"></head><body class="vscode-dark" style="--vscode-font-size:${fontSize}px"><main id="document"></main><script nonce="test" src="/webview.js"></script></body></html>` });
  });
  await page.addInitScript(() => { window.messages = []; window.acquireVsCodeApi = () => ({ postMessage: message => window.messages.push(message), getState: () => window.previewState ?? window.initialThemeState, setState: state => { window.previewState = state; } }); });
  await page.goto('https://preview.test/');
  await page.waitForFunction(() => window.messages.some(m => m.type === 'ready'));
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), blocks);
  await expect(page.locator('[data-rendered="true"]')).toHaveCount(2);
  await expect(page.locator('[data-rendered="error"]')).toHaveCount(1);
  await expect(page.locator('.diagram-card').first().locator('.drawing svg')).toContainText('Open Markdown');
}
async function openOptions(page) {
  const toggle = page.getByRole('button', { name: 'More preview options' });
  if (await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
}

test('mindmap layout stays isolated between tree and flowchart renders', async ({ page }) => {
  await setup(page);
  const source = [
    'mindmap\n  root((First))\n    One\n    Two',
    'flowchart LR\n  A[Start] --> B[Done]',
    'treeView-beta\n  "Project/"\n    "src/"\n      "a long filename with spaces.ts"\n    "docs/"\n      "README.md"',
    'mindmap\n  root((Last))\n    Three\n    Four'
  ].map(diagram => '```mermaid\n' + diagram + '\n```').join('\n\n');
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(source));
  await expect(page.locator('[data-rendered="true"]')).toHaveCount(4);
  await expect(page.locator('[data-rendered="error"]')).toHaveCount(0);
  const tree = page.locator('.diagram-card').nth(2);
  await expect(tree.locator('.tree-row')).toHaveCount(5);
  await expect(tree.locator('.treeView-node-label')).toContainText(['Project', 'src', 'a long filename with spaces.ts', 'docs', 'README.md']);
  const drawing = tree.locator('.drawing');
  const branchToggle = tree.getByRole('button', { name: 'Collapse src', exact: true });
  const expandAll = tree.getByRole('button', { name: 'Expand all', exact: true });
  await page.mouse.move(0, 0);
  await expect(branchToggle).toHaveCSS('opacity', '1');
  await expect(branchToggle.locator('.tree-toggle-mark')).toHaveAttribute('d', 'M-4,-2L0,2L4,-2');
  await expect(expandAll).toHaveCSS('opacity', '0');
  await tree.hover();
  await expect(branchToggle).toHaveCSS('opacity', '1');
  await expect(expandAll).toHaveCSS('opacity', '1');
  await page.mouse.move(0, 0);
  await expect(branchToggle).toHaveCSS('opacity', '1');
  await expect(expandAll).toHaveCSS('opacity', '0');
  await expandAll.focus();
  await expect(branchToggle).toHaveCSS('opacity', '1');
  await expect(expandAll).toHaveCSS('opacity', '1');
  await branchToggle.focus();
  await expect(branchToggle).toHaveCSS('opacity', '1');
  const bounds = () => drawing.locator('svg').first().evaluate(svg => ({ width: svg.viewBox.baseVal.width, height: svg.viewBox.baseVal.height }));
  const expanded = await bounds();
  const bodyHeight = await tree.locator('.card-body').evaluate(el => el.offsetHeight);
  await tree.getByRole('button', { name: 'Collapse docs', exact: true }).click();
  expect((await bounds()).width).toBe(expanded.width);
  expect(await tree.locator('.card-body').evaluate(el => el.offsetHeight)).toBeLessThan(bodyHeight);
  await tree.getByRole('button', { name: 'Expand docs', exact: true }).press('ArrowRight');
  await expect(tree.locator('.tree-row:visible')).toHaveCount(5);
  const transform = await drawing.evaluate(el => el.style.transform);
  await tree.getByRole('button', { name: 'Collapse src', exact: true }).click();
  await expect(tree.getByRole('button', { name: 'Expand src', exact: true }).locator('.tree-toggle-mark')).toHaveAttribute('d', 'M-2,-4L2,0L-2,4');
  await expect(tree.locator('.tree-row:visible')).toHaveCount(4);
  await expect(tree.locator('.tree-connector')).toHaveCount(3);
  expect((await bounds()).height).toBeLessThan(expanded.height);
  expect(await drawing.evaluate(el => el.style.transform)).toBe(transform);
  await tree.getByRole('button', { name: 'Expand src', exact: true }).press('Enter');
  await expect(tree.locator('.tree-row:visible')).toHaveCount(5);
  await tree.getByRole('button', { name: 'Collapse all', exact: true }).click();
  await expect(tree.locator('.tree-row:visible')).toHaveCount(1);
  await tree.getByRole('button', { name: 'Expand Project', exact: true }).click();
  await expect(tree.locator('.tree-row:visible')).toHaveCount(3);
  await tree.getByRole('button', { name: 'Expand all', exact: true }).click();
  await expect(tree.locator('.tree-row:visible')).toHaveCount(5);
  expect(await bounds()).toEqual(expanded);
  await tree.hover();
  await tree.getByRole('button', { name: 'Show chart in full screen' }).click();
  await expect(tree.locator('.tree-row:visible')).toHaveCount(5);
  await tree.getByRole('button', { name: 'Collapse src', exact: true }).press(' ');
  await expect(tree.locator('.tree-row:visible')).toHaveCount(4);
  await page.keyboard.press('Escape');
  await menu(tree);
  await tree.getByRole('menuitem', { name: 'Download as image', exact: true }).click();
  await page.waitForFunction(() => window.messages.some(message => message.type === 'download'));
  const png = Buffer.from(await page.evaluate(() => window.messages.find(message => message.type === 'download').data), 'base64');
  expect(png.readUInt32BE(20)).toBeLessThan(Math.ceil(expanded.height * 2));
  await menu(tree);
  await tree.getByRole('menuitem', { name: 'Copy as Code', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.messages.filter(message => message.type === 'copy').length)).toBe(1);
});
test.describe('tree controls on touch devices', () => {
  test.use({ hasTouch: true, isMobile: true });
  test('tree buttons stay visible without hover', async ({ page }) => {
    await setup(page);
    const source = '```mermaid\ntreeView-beta\n  "Project/"\n    "README.md"\n```';
    await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(source));
    await expect(page.locator('[data-rendered="true"]')).toHaveCount(1);
    const tree = page.locator('.diagram-card');
    await expect(tree.getByRole('button', { name: 'Expand all', exact: true })).toHaveCSS('opacity', '1');
    const toggle = tree.getByRole('button', { name: 'Collapse Project', exact: true });
    await expect(toggle).toHaveCSS('opacity', '1');
    await toggle.tap();
    await expect(tree.locator('.tree-row:visible')).toHaveCount(1);
  });
});

async function menu(card) {
  const page = card.page();
  const options = page.getByRole('dialog', { name: 'Preview options' });
  if (await options.isVisible()) {
    await options.getByRole('radio', { name: 'Mono', exact: true }).focus();
    await page.keyboard.press('Escape');
    await expect(options).toBeHidden();
  }
  await card.hover();
  await card.getByRole('button', { name: 'More diagram actions' }).click();
}

for (const markdownSize of [13, 14, 24]) {
  test(`diagram text follows ${markdownSize}px Markdown with a 16px ceiling and no small-chart enlargement`, async ({ page }) => {
    await setup(page, markdownSize);
    const text = 'Normal Markdown paragraph.\n\n```mermaid\nflowchart TD\nA[Start] --> B[Done]\n```\n\n' + fs.readFileSync('samples/renewal.md', 'utf8');
    await page.setViewportSize({ width: 1800, height: 1000 });
    await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(text));
    await expect(page.locator('[data-rendered="true"]')).toHaveCount(2);
    const first = page.locator('.diagram-card').first();
    const metrics = () => page.locator('.diagram-card .drawing svg').evaluateAll(svgs => svgs.map(svg => {
      const text = svg.querySelector('.node text');
      const transform = text.getScreenCTM();
      return { size: Number.parseFloat(getComputedStyle(text).fontSize), scale: Math.hypot(transform.a, transform.b), width: svg.getBoundingClientRect().width, natural: svg.viewBox.baseVal.width };
    }));
    for (const metric of await metrics()) {
      expect(metric.size).toBe(Math.min(16, markdownSize));
      expect(metric.scale).toBeLessThanOrEqual(1.001);
      expect(metric.width).toBeLessThanOrEqual(metric.natural + 0.1);
    }
    const labels = await page.locator('.diagram-card .drawing .edgeLabel text').evaluateAll(nodes =>
      nodes.map(node => parseFloat(getComputedStyle(node).fontSize)));
    expect(labels.length).toBeGreaterThan(0);
    for (const size of labels) expect(size).toBeCloseTo(Math.min(16, markdownSize) * 0.9);
    const shape = await first.locator('.node > rect').first().evaluate(el => ({ width: Number(el.getAttribute('width')), height: Number(el.getAttribute('height')) }));
    const size = Math.min(16, markdownSize);
    expect(shape.width / size).toBeGreaterThan(15);
    expect(shape.width / size).toBeLessThan(15.3);
    expect(shape.height / size).toBeGreaterThan(4);
    expect(shape.height / size).toBeLessThan(4.5);
    expect(await first.locator('.card-body').evaluate(el => el.clientHeight)).toBeLessThan(300);
    for (const edge of ['L_Notify_Email_0', 'L_Email_Done_0']) {
      const points = await page.locator(`.flowchart-link[id$="${edge}"]`).evaluate(el => JSON.parse(atob(el.getAttribute('data-points'))));
      expect(Math.max(...points.map(p => p.x)) - Math.min(...points.map(p => p.x))).toBeLessThan(0.1);
    }
    await first.hover(); await first.getByRole('button', { name: 'Show chart in full screen' }).click();
    expect((await metrics())[0].size).toBe(Math.min(16, markdownSize));
    expect((await metrics())[0].scale).toBeLessThanOrEqual(1.001);
    await page.keyboard.press('Escape');
    if (markdownSize === 14) await first.screenshot({ path: 'test-results/standard-diagram-font.png' });
  });
}

test('hover-only controls, independent menus, copy identity, focus, scroll and source bytes', async ({ page }) => {
  const before = hash(); await setup(page);
  const cards = page.locator('.diagram-card'), first = cards.first();
  await page.mouse.move(0, 0);
  await expect(first.locator('.chart-actions')).toHaveCSS('opacity', '0');
  await expect(page.getByRole('button', { name: /^(Code|Preview|Zoom in|Zoom out|Reset)$/ })).toHaveCount(0);
  await expect(cards.nth(2).locator('.error')).toContainText('Unable to render');
  await expect(page.locator('.prose').last()).toContainText('final paragraph');
  await cards.nth(1).locator('.viewport').focus(); await page.evaluate(() => { window.scrollTo(0, 150); window.originalFocus = document.activeElement; });
  const y = await page.evaluate(() => scrollY);
  await menu(first);
  await expect(first.getByRole('menuitem', { name: 'Download as image' })).toBeVisible();
  await expect(first.getByRole('menuitem', { name: 'Copy as Code' })).toBeVisible();
  await expect(cards.nth(1).getByRole('menu')).toBeHidden();
  expect(await page.evaluate(() => scrollY)).toBe(y);
  expect(await page.evaluate(() => document.activeElement === window.originalFocus)).toBe(true);
  await first.getByRole('menuitem', { name: 'Copy as Code' }).click();
  expect(await page.evaluate(() => window.messages.find(m => m.type === 'copy').id)).toBe(blocks.find(b => b.kind === 'diagram').id);
  await expect(first.getByRole('menu')).toBeHidden();
  await menu(first); await page.screenshot({ path: 'test-results/chart-menu.png', fullPage: true });
  await menu(cards.nth(1)); await expect(first.getByRole('menu')).toBeHidden();
  expect(hash()).toBe(before);
});

test('keyboard menu, pan, zoom and reset; Edit Markdown stays optional', async ({ page }) => {
  await setup(page); const first = page.locator('.diagram-card').first();
  const more = first.getByRole('button', { name: 'More diagram actions' });
  await more.focus(); await page.keyboard.press('ArrowDown');
  await expect(first.getByRole('menuitem', { name: 'Download as image' })).toBeFocused();
  await page.keyboard.press('ArrowDown'); await expect(first.getByRole('menuitem', { name: 'Copy as Code' })).toBeFocused();
  await page.keyboard.press('Escape'); await expect(more).toBeFocused();
  const viewport = first.locator('.viewport'); await viewport.focus(); await page.keyboard.press('+');
  await expect(first.locator('.drawing')).toHaveAttribute('style', /scale\(1.2\)/);
  await viewport.hover(); await page.mouse.down(); await page.mouse.move(650, 350); await page.mouse.up();
  expect(await first.locator('.drawing').getAttribute('style')).not.toMatch(/translate\(0px, 0px\)/);
  await page.keyboard.press('0'); await expect(first.locator('.drawing')).toHaveAttribute('style', /translate\(0px, 0px\) scale\(1\)/);
  await page.getByRole('button', { name: 'Edit Markdown' }).click();
  expect(await page.evaluate(() => window.messages.filter(m => m.type === 'edit'))).toEqual([{ type: 'edit' }]);
  await openOptions(page);
  await page.getByRole('button', { name: 'Set as Default Markdown Viewer' }).click();
  expect(await page.evaluate(() => window.messages.filter(m => m.type === 'setDefault'))).toEqual([{ type: 'setDefault' }]);
});

test('fullscreen fills the webview, traps focus and restores scroll, height and transform', async ({ page }) => {
  await setup(page); const first = page.locator('.diagram-card').first();
  await first.locator('.viewport').focus(); await page.keyboard.press('+');
  const transform = await first.locator('.drawing').getAttribute('style');
  await page.evaluate(() => window.scrollTo(0, 150));
  const y = await page.evaluate(() => scrollY), height = await first.evaluate(el => el.offsetHeight);
  await first.hover(); await first.getByRole('button', { name: 'Show chart in full screen' }).click();
  await expect(first).toHaveClass(/is-fullscreen/); await expect(first).toHaveAttribute('aria-modal', 'true');
  expect(await first.evaluate(el => ({ x: el.getBoundingClientRect().x, y: el.getBoundingClientRect().y, width: el.clientWidth, height: el.clientHeight }))).toEqual({ x: 0, y: 0, width: 1000, height: 700 });
  await expect(first.locator('.viewport')).toBeFocused(); await page.keyboard.press('Tab');
  await expect(first.getByRole('button', { name: 'More diagram actions' })).toBeFocused();
  await page.keyboard.press('Escape'); await expect(first).not.toHaveClass(/is-fullscreen/);
  expect(await page.evaluate(() => scrollY)).toBe(y); expect(await first.evaluate(el => el.offsetHeight)).toBe(height);
  expect(await first.locator('.drawing').getAttribute('style')).toBe(transform);
  await first.hover(); await first.getByRole('button', { name: 'Show chart in full screen' }).click();
  await first.getByRole('button', { name: 'Exit full screen' }).click();
  await expect(page.locator('.diagram-placeholder')).toHaveCount(0);
});

test('download produces a valid full-diagram PNG; broken diagram can still copy code', async ({ page }) => {
  await setup(page); const cards = page.locator('.diagram-card');
  await menu(cards.first()); await cards.first().getByRole('menuitem', { name: 'Download as image' }).click();
  await page.waitForFunction(() => window.messages.some(m => m.type === 'download'));
  const message = await page.evaluate(() => window.messages.find(m => m.type === 'download'));
  expect(message.id).toBe(blocks.find(b => b.kind === 'diagram').id);
  const png = Buffer.from(message.data, 'base64');
  expect(png.subarray(0, 8)).toEqual(Buffer.from([137,80,78,71,13,10,26,10]));
  expect(png.readUInt32BE(16)).toBeGreaterThan(100); expect(png.readUInt32BE(20)).toBeGreaterThan(100);
  const alpha = await page.evaluate(async data => {
    const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const canvas = document.createElement('canvas'); canvas.width = bitmap.width; canvas.height = bitmap.height;
    const context = canvas.getContext('2d'); context.drawImage(bitmap, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0, opaque = 0;
    for (let i = 3; i < pixels.length; i += 4) { if (pixels[i] === 0) transparent++; if (pixels[i] === 255) opaque++; }
    return { corner: pixels[3], transparent, opaque };
  }, message.data);
  expect(alpha.corner).toBe(0);
  expect(alpha.transparent).toBeGreaterThan(100);
  expect(alpha.opaque).toBeGreaterThan(100);
  fs.writeFileSync('test-results/exported-diagram.png', png);
  await menu(cards.nth(2)); await expect(cards.nth(2).getByRole('menuitem', { name: 'Download as image' })).toBeDisabled();
  await cards.nth(2).getByRole('menuitem', { name: 'Copy as Code' }).click();
  expect(await page.evaluate(() => window.messages.filter(m => m.type === 'copy').at(-1).id)).toBe(blocks.filter(b => b.kind === 'diagram')[2].id);
});

test('expanded chart remains usable when embedded native fullscreen is denied', async ({ page }) => {
  await page.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('Denied by embedder')); });
  await setup(page); const first = page.locator('.diagram-card').first();
  await first.hover(); await first.getByRole('button', { name: 'Show chart in full screen' }).click();
  await expect(first).toHaveClass(/is-fullscreen/);
  expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();
  await page.keyboard.press('Escape'); await expect(first).not.toHaveClass(/is-fullscreen/);
  await expect(page.locator('.diagram-placeholder')).toHaveCount(0);
});

test('live edits preserve unchanged DOM, zoom, open menu, focus and reading anchor', async ({ page }) => {
  await setup(page); const first = page.locator('.diagram-card').first();
  await first.locator('.viewport').focus(); await page.keyboard.press('+');
  const transform = await first.locator('.drawing').getAttribute('style');
  await first.getByRole('button', { name: 'More diagram actions' }).focus(); await page.keyboard.press('Enter');
  await page.evaluate(() => { window.originalCard = document.querySelector('.diagram-card'); window.scrollTo(0, 300); });
  const top = await first.evaluate(el => el.getBoundingClientRect().top);
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(sample.replace('Each diagram has', 'Extra paragraph.\n\nEach diagram has')));
  await expect(page.locator('.prose').first()).toContainText('Extra paragraph');
  expect(await page.evaluate(() => document.querySelector('.diagram-card') === window.originalCard)).toBe(true);
  expect(await first.locator('.drawing').getAttribute('style')).toBe(transform);
  await expect(first.getByRole('menuitem', { name: 'Download as image' })).toBeFocused();
  expect(Math.abs((await first.evaluate(el => el.getBoundingClientRect().top)) - top)).toBeLessThanOrEqual(1);
});

test('Markdown stays inert and removing a fullscreen card clears the overlay', async ({ page }) => {
  const remote = []; page.on('request', r => { if (!r.url().startsWith('https://preview.test/')) remote.push(r.url()); });
  await setup(page); const first = page.locator('.diagram-card').first();
  await first.hover(); await first.getByRole('button', { name: 'Show chart in full screen' }).click();
  const malicious = parseDocument('<script>window.pwned=1</script>\n\n![remote](https://evil.invalid/x)\n\n```mermaid\nflowchart LR\n A-->B\n click A "https://evil.invalid"\n```');
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), malicious);
  await expect(page.locator('[data-rendered="true"]')).toHaveCount(1);
  await expect(page.locator('.is-fullscreen, .diagram-placeholder')).toHaveCount(0);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
  expect(await page.evaluate(() => window.pwned)).toBeUndefined(); expect(remote).toEqual([]);
  await expect(page.locator('a, img, iframe')).toHaveCount(0);
});

test('renewal reference retains styling and fits a tall graph in fullscreen', async ({ page }) => {
  await setup(page); await page.setViewportSize({ width: 1300, height: 1000 });
  const source = fs.readFileSync('samples/renewal.md', 'utf8');
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(source));
  await expect(page.locator('[data-rendered="true"]')).toHaveCount(1);
  const card = page.locator('.diagram-card'); await expect(card.locator('.node')).toHaveCount(16); await expect(card.locator('.mbpDecision')).toHaveCount(3);
  expect(await card.locator('.mbpDecision > rect').first().evaluate(el => getComputedStyle(el).strokeDasharray)).toBe('2px, 3px');
  await expect(card.locator('.edgeLabel rect.background')).toHaveCount(7);
  for (const edge of ['L_Notify_Email_0', 'L_Email_Done_0']) {
    const points = await card.locator(`.flowchart-link[id$="${edge}"]`).evaluate(el => JSON.parse(atob(el.getAttribute('data-points'))));
    expect(Math.max(...points.map(p => p.x)) - Math.min(...points.map(p => p.x))).toBeLessThan(0.1);
    expect(points.at(-1).y).toBeGreaterThan(points[0].y);
  }
  const bends = await card.locator('.flowchart-link').evaluateAll(edges => edges.reduce((total, el) => {
    const points = JSON.parse(atob(el.getAttribute('data-points')));
    for (let i = 1; i < points.length - 1; i++) {
      const a = points[i - 1], b = points[i], c = points[i + 1];
      if (Math.abs((b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)) > 0.1) total++;
    }
    return total;
  }, 0));
  expect(bends).toBeLessThanOrEqual(12);
  await page.mouse.move(0,0); await card.screenshot({ path: 'test-results/renewal-reference.png' });
  await page.evaluate(() => window.scrollTo(0, 100));
  await card.getByRole('button', { name: 'Show chart in full screen' }).focus(); await page.keyboard.press('Enter');
  const screenBounds = await card.locator('.drawing svg').evaluate(el => ({ top: el.getBoundingClientRect().top, bottom: el.getBoundingClientRect().bottom }));
  expect(screenBounds.top).toBeGreaterThanOrEqual(0);
  expect(screenBounds.bottom).toBeLessThanOrEqual(1000);
  await page.keyboard.press('Escape');
  expect(fs.readFileSync('samples/renewal.md', 'utf8')).toBe(source);
});

test('nested graphs and explicit shapes still render', async ({ page }) => {
  await setup(page);
  const source = '> Before\n>\n> ```mermaid\n> flowchart LR\n> subgraph G["Group"]\n> A["Literal {braces} and [brackets]"] --> B{Ready?}:::existing\n> B --> C[(Database)]\n> end\n> classDef existing fill:#123\n> ```\n> After';
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(source));
  await expect(page.locator('[data-rendered="true"]')).toHaveCount(1);
  await expect(page.locator('blockquote .diagram-card')).toHaveCount(1); await expect(page.locator('.mbpDecision.existing')).toHaveCount(1);
  await expect(page.locator('.drawing svg')).toContainText('Literal {braces} and [brackets]');
});

test('icon controls switch the whole preview and striped tables without rerendering diagrams', async ({ page }) => {
  await setup(page);
  const table = '# Theme and table sample\n\n| Name | Status |\n| --- | --- |\n| Alpha | Ready |\n| Beta | Pending |\n| Gamma | Complete |\n\n';
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(table + sample));
  const first = page.locator('.diagram-card').first();
  await first.locator('.viewport').focus(); await page.keyboard.press('+');
  const transform = await first.locator('.drawing').getAttribute('style');
  await page.evaluate(() => { window.originalSvg = document.querySelector('.drawing').shadowRoot.querySelector('svg'); window.scrollTo(0,0); });
  const edit = page.getByRole('button', { name: 'Edit Markdown', exact: true });
  await expect(edit.locator('svg')).toHaveCount(1); expect(await edit.textContent()).toBe('');
  await openOptions(page);
  await expect(page.getByRole('button', { name: 'Auto theme' })).toHaveAttribute('aria-pressed', 'true');
  await openOptions(page);
  await page.getByRole('button', { name: 'Light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(first.locator('.viewport')).toHaveCSS('background-color', 'rgb(248, 250, 252)');
  await expect(first.locator('.node > rect').first()).toHaveCSS('fill', 'rgb(237, 239, 243)');
  await expect(page.locator('.diagram-card').nth(1).locator('rect.actor').first()).toHaveCSS('fill', 'rgb(237, 239, 243)');
  await expect(page.locator('tbody tr')).toHaveCount(3);
  await expect(page.locator('tbody tr').nth(0)).toHaveCSS('background-color', 'rgb(229, 231, 235)');
  expect(await page.locator('tbody tr').nth(1).evaluate(el => getComputedStyle(el).backgroundColor)).not.toBe('rgb(229, 231, 235)');
  expect(await page.evaluate(() => window.originalSvg === document.querySelector('.drawing').shadowRoot.querySelector('svg'))).toBe(true);
  expect(await first.locator('.drawing').getAttribute('style')).toBe(transform);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(await page.evaluate(() => window.previewState.theme)).toBe('light');
  await first.locator('.viewport').focus(); await page.keyboard.press('0'); await page.evaluate(() => window.scrollTo(0,0));
  await page.screenshot({ path: 'test-results/light-theme-table.png', fullPage: true });
  await openOptions(page);
  await page.getByRole('button', { name: 'Dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(32, 33, 35)');
  await expect(first.locator('.node > rect').first()).toHaveCSS('fill', 'rgb(77, 79, 83)');
  await expect(page.locator('tbody tr').nth(0)).toHaveCSS('background-color', 'rgb(69, 71, 75)');
  await page.screenshot({ path: 'test-results/dark-theme-table.png', fullPage: true });
});

test('Auto follows VS Code and OS theme changes; manual mode stays selected', async ({ page }) => {
  await setup(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.evaluate(() => { document.body.className = 'vscode-light'; });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await openOptions(page);
  await page.getByRole('button', { name: 'Dark theme' }).click();
  await page.evaluate(() => { document.body.className = 'vscode-high-contrast-light'; });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await openOptions(page);
  await page.getByRole('button', { name: 'Auto theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.evaluate(() => { document.body.className = ''; });
  await page.emulateMedia({ colorScheme: 'dark' }); await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' }); await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('saved theme restores and PNG export reflects the selected diagram colors', async ({ page }) => {
  await page.addInitScript(() => { window.initialThemeState = { theme: 'light' }; });
  await setup(page); await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await openOptions(page);
  await expect(page.getByRole('button', { name: 'Light theme' })).toHaveAttribute('aria-pressed', 'true');
  const card = page.locator('.diagram-card').first();
  await menu(card); await card.getByRole('menuitem', { name: 'Download as image' }).click();
  await page.waitForFunction(() => window.messages.filter(m => m.type === 'download').length === 1);
  const lightData = await page.evaluate(() => window.messages.find(m => m.type === 'download').data);
  fs.writeFileSync('test-results/light-diagram.png', Buffer.from(lightData, 'base64'));
  await openOptions(page);
  await page.getByRole('button', { name: 'Dark theme' }).click();
  await menu(card); await card.getByRole('menuitem', { name: 'Download as image' }).click();
  await page.waitForFunction(() => window.messages.filter(m => m.type === 'download').length === 2);
  const darkData = await page.evaluate(() => window.messages.filter(m => m.type === 'download').at(-1).data);
  expect(darkData).not.toBe(lightData);
  fs.writeFileSync('test-results/dark-diagram.png', Buffer.from(darkData, 'base64'));
});

test('non-flowchart diagram palettes also follow light and dark themes', async ({ page }) => {
  await setup(page);
  const source = '```mermaid\nerDiagram\n COMPANY ||--o{ USER : employs\n COMPANY {\n string name\n }\n USER {\n string name\n }\n```';
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(source));
  await expect(page.locator('[data-rendered="true"]')).toHaveCount(1);
  const fills = () => page.locator('.drawing svg .outer-path path[fill]').evaluateAll(paths => paths.map(path => getComputedStyle(path).fill));
  expect(await fills()).toContain('rgb(77, 79, 83)');
  await openOptions(page);
  await page.getByRole('button', { name: 'Light theme' }).click();
  expect(await fills()).toContain('rgb(237, 239, 243)');
  expect(await fills()).not.toContain('rgb(77, 79, 83)');
});

test('diagram colors default to gray, persist with theme, preserve geometry and export selected colors', async ({ page }) => {
  await setup(page);
  await openOptions(page);
  const picker = page.getByRole('group', { name: 'Diagram color' });
  await expect(picker.getByRole('button')).toHaveCount(8);
  const positions = await picker.getByRole('button').evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().top));
  expect(new Set(positions).size).toBe(2);
  expect(positions.filter(top => top === positions[0])).toHaveLength(4);
  await expect(page.locator('.preview-options')).toHaveCSS('width', '134px');
  await expect(picker.getByRole('button', { name: 'Gray', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const card = page.locator('.diagram-card').first();
  await card.locator('.viewport').focus(); await page.keyboard.press('+');
  const transform = await card.locator('.drawing').getAttribute('style');
  await page.evaluate(() => { window.originalSvg = document.querySelector('.drawing').shadowRoot.querySelector('svg'); });
  const dark = ['rgb(77, 79, 83)', 'rgb(22, 48, 70)', 'rgb(24, 25, 27)', 'rgb(26, 67, 52)', 'rgb(81, 38, 45)', 'rgb(81, 52, 28)', 'rgb(255, 255, 255)', 'rgb(61, 42, 80)'];
  const light = ['rgb(237, 239, 243)', 'rgb(240, 250, 255)', 'rgb(29, 31, 34)', 'rgb(235, 253, 241)', 'rgb(255, 240, 243)', 'rgb(255, 248, 229)', 'rgb(255, 255, 255)', 'rgb(250, 240, 255)'];
  for (const [i, color] of ['gray', 'blue', 'black', 'green', 'red', 'orange', 'white', 'purple'].entries()) {
  await openOptions(page);
    await page.getByRole('button', { name: 'Dark theme', exact: true }).click();
  await openOptions(page);
    await picker.getByRole('button', { name: new RegExp('^' + color + '$', 'i') }).click();
    await expect(card.locator('.node > rect').first()).toHaveCSS('fill', dark[i]);
    await expect(page.locator('.diagram-card').nth(1).locator('rect.actor').first()).toHaveCSS('fill', dark[i]);
  await openOptions(page);
    await page.getByRole('button', { name: 'Light theme', exact: true }).click();
    await expect(card.locator('.node > rect').first()).toHaveCSS('fill', light[i]);
    expect(await page.evaluate(() => window.previewState.color)).toBe(color);
    expect(await page.evaluate(() => window.previewState.theme)).toBe('light');
  }
  expect(await page.evaluate(() => window.originalSvg === document.querySelector('.drawing').shadowRoot.querySelector('svg'))).toBe(true);
  expect(await card.locator('.drawing').getAttribute('style')).toBe(transform);
  await openOptions(page);
  await picker.getByRole('button', { name: new RegExp('^' + 'green' + '$', 'i') }).click();
  await menu(card); await card.getByRole('menuitem', { name: 'Download as image' }).click();
  await page.waitForFunction(() => window.messages.some(m => m.type === 'download'));
  const green = await page.evaluate(() => window.messages.find(m => m.type === 'download').data);
  const hasGreen = await page.evaluate(async data => {
    const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))], { type: 'image/png' }));
    const image = new Image(); image.src = url; await image.decode(); URL.revokeObjectURL(url);
    const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
    const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
    for (let i = 0; i < pixels.length; i += 4) if (pixels[i] === 235 && pixels[i+1] === 253 && pixels[i+2] === 241 && pixels[i+3] === 255) return true;
    return false;
  }, green);
  expect(hasGreen).toBe(true);
});

test('saved color restores and set-default stays a repeatable action without status text', async ({ page }) => {
  await page.addInitScript(() => { window.initialThemeState = { theme: 'dark', color: 'orange' }; });
  await setup(page);
  await openOptions(page);
  await expect(page.getByRole('group', { name: 'Diagram color' }).getByRole('button', { name: 'Orange', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const action = page.getByRole('button', { name: 'Set as Default Markdown Viewer', exact: true });
  for (let i = 0; i < 2; i++) {
    await action.click();
    expect(await page.evaluate(() => window.messages.at(-1).type)).toBe('setDefault');
    await expect(action).toBeEnabled();
  }
  await expect(page.locator('.default-status')).toHaveCount(0);
  await expect(page.getByText('Not set as default', { exact: true })).toHaveCount(0);
});

test('Mono changes preview text and persists while table headers never wrap', async ({ page }) => {
  await setup(page);
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument('A paragraph.\n\n| A long header label | Other |\n| --- | --- |\n| Value | Value |'));
  await openOptions(page);
  const mono = page.getByRole('radio', { name: 'Mono', exact: true });
  await expect(mono).not.toBeChecked();
  await expect(page.getByRole('radio', { name: 'Default' })).toBeChecked();
  await mono.click();
  await expect(mono).toBeChecked();
  expect(await page.locator('.prose').evaluate(el => getComputedStyle(el).fontFamily)).toMatch(/monospace|Consolas/);
  expect(await page.evaluate(() => window.messages.filter(m => m.type === 'savePreferences').at(-1).mono)).toBe(true);
  await page.setViewportSize({ width: 340, height: 700 });
  await expect(page.locator('th').first()).toHaveCSS('white-space', 'nowrap');
  await expect(page.locator('th').first()).toHaveCSS('word-break', 'normal');
  await page.evaluate(() => window.postMessage({ type: 'preferences', theme: 'dark', color: 'gray', mono: true }, '*'));
  await expect(mono).toBeChecked();
  await mono.press('ArrowLeft');
  await expect(page.getByRole('radio', { name: 'Default' })).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-mono', 'false');
});

test('stored appearance overrides stale tab state and user changes request persistent saves', async ({ page }) => {
  await setup(page);
  await page.evaluate(() => window.postMessage({ type: 'preferences', theme: 'light', color: 'red' }, '*'));
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('html')).toHaveAttribute('data-diagram-color', 'red');
  await openOptions(page);
  await expect(page.getByRole('group', { name: 'Diagram color' }).getByRole('button', { name: 'Red', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Auto theme' }).click();
  await page.getByRole('group', { name: 'Diagram color' }).getByRole('button', { name: new RegExp('^' + 'green' + '$', 'i') }).click();
  expect(await page.evaluate(() => window.messages.filter(m => m.type === 'savePreferences').at(-1))).toEqual({ type: 'savePreferences', theme: 'auto', color: 'green', mono: false, animate: false });
  await page.evaluate(() => window.postMessage({ type: 'preferences', theme: 'dark', color: 'blue' }, '*'));
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('group', { name: 'Diagram color' }).getByRole('button', { name: 'Blue', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('compact preview toolbar hides settings and dismisses with Escape and outside clicks', async ({ page }) => {
  await setup(page);
  const toolbar = page.getByRole('navigation', { name: 'Markdown actions' });
  await expect(toolbar.getByRole('button')).toHaveCount(2);
  await expect(toolbar).toHaveCSS('border-top-width', '0px');
  const toggle = page.getByRole('button', { name: 'More preview options' });
  await toggle.focus(); await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Preview options' })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Auto theme' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await page.locator('.prose').first().click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  const card = page.locator('.diagram-card').first();
  await card.hover();
  await expect(card.getByRole('button', { name: 'More diagram actions' })).toHaveCSS('width', '24px');
  await expect(card.getByRole('button', { name: 'Show chart in full screen' })).toHaveCSS('height', '24px');
});

test('relative file links activate with mouse and keyboard and table header has thick top and bottom borders', async ({ page }) => {
  await setup(page);
  const source = String.raw`[sample Markdown]\(samples/details.md)` + '\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n| 3 | 4 |';
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(source));
  const link = page.getByRole('link', { name: 'sample Markdown' });
  await link.click();
  await link.focus(); await page.keyboard.press('Enter');
  expect(await page.evaluate(() => window.messages.filter(m => m.type === 'openFile').map(m => m.path))).toEqual(['samples/details.md', 'samples/details.md']);
  const header = page.locator('th').first();
  await expect(header).toHaveCSS('border-top-width', '3px');
  await expect(header).toHaveCSS('border-left-width', '0px');
  await expect(header).toHaveCSS('border-right-width', '0px');
  await expect(header).toHaveCSS('border-bottom-width', '3px');
  await expect(header).toHaveCSS('background-color', 'rgb(32, 33, 35)');
  await expect(page.locator('tbody tr').first()).toHaveCSS('background-color', 'rgb(69, 71, 75)');
});

test('complex vertical sample preserves classDef and tables follow every diagram palette', async ({ page }) => {
  await setup(page);
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(fs.readFileSync('samples/vertical.md', 'utf8')));
  await expect(page.locator('[data-rendered="true"]')).toHaveCount(1);
  await expect(page.locator('.node')).toHaveCount(22);
  const outcome = page.locator('.node.success rect').first();
  await expect(outcome).toHaveCSS('fill', 'rgb(209, 250, 229)');
  for (const theme of ['Light', 'Dark']) {
  await openOptions(page);
    await page.getByRole('button', { name: theme + ' theme', exact: true }).click();
    for (const color of ['gray', 'blue', 'black', 'green', 'red', 'orange', 'white', 'purple']) {
  await openOptions(page);
      await page.getByRole('group', { name: 'Diagram color' }).getByRole('button', { name: new RegExp('^' + color + '$', 'i') }).click();
      const colors = await page.locator('tbody tr').nth(0).evaluate(row => {
        const node = document.querySelector('.drawing').shadowRoot.querySelector('.node:not(.success):not(.pending):not(.exception) rect');
        return { row: getComputedStyle(row).backgroundColor, node: getComputedStyle(node).fill, text: getComputedStyle(row).color };
      });
      const base = colors.row.match(/\d+/g).map(Number);
      expect(colors.node).toBe('rgb(' + base.map(channel => Math.min(255, channel + 8)).join(', ') + ')');
      expect(colors.text).not.toBe(colors.row);
      await expect(outcome).toHaveCSS('fill', 'rgb(209, 250, 229)');
    }
  }
});

test('GIF images load locally and external images request consent before fetching', async ({ page }) => {
  await setup(page);
  let localRequests = 0, remoteRequests = 0;
  await page.route('https://images.test/**', route => {
    if (route.request().url().includes('/local.gif')) localRequests++; else remoteRequests++;
    return route.fulfill({ path: path.resolve('assets/details/preview.gif'), contentType: 'image/gif' });
  });
  const imageBlocks = parseDocument('![Local GIF]\\(assets/demo.gif)\n\n![External GIF](https://images.test/remote.gif)', () => 'https://images.test/local.gif');
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), imageBlocks);
  await expect(page.getByAltText('Local GIF')).toBeVisible();
  await expect.poll(() => page.getByAltText('Local GIF').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  expect(localRequests).toBe(1);
  expect(remoteRequests).toBe(0);
  await expect(page.getByAltText('External GIF')).toHaveCount(0);
  await page.getByRole('button', { name: 'Load external image: External GIF' }).click();
  await expect.poll(() => page.getByAltText('External GIF').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  expect(remoteRequests).toBe(1);
  await page.route('https://images.test/missing.gif', route => route.abort());
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument('![Missing](missing.gif)', () => 'https://images.test/missing.gif'));
  await expect(page.getByText('Missing', { exact: true })).toBeVisible();
});

test('README links compact motion demos and a working preview controls sample', async ({ page }) => {
  await setup(page);
  const readme = fs.readFileSync('README.md', 'utf8');
  expect(readme).not.toContain('```mermaid');
  const versions = [...readme.matchAll(/^### .* (0\.1\.\d+)$/gm)].map(m => m[1]);
  const changelog = fs.readFileSync('CHANGELOG.md', 'utf8');
  const positions = versions.map(v => changelog.indexOf('## ' + v + '\r\n') >= 0
    ? changelog.indexOf('## ' + v + '\r\n') : changelog.indexOf('## ' + v + '\n'));
  expect(positions).toHaveLength(8);
  expect(positions[0]).toBeGreaterThan(0);
  expect(positions).toEqual([...positions].sort((a, b) => a - b));
  for (const file of ['follow-route', 'animated-arrows', 'fit-columns', 'sort-rows', 'compact-table', 'find-preview', 'diagram-colors', 'switch-theme']) {
    const path = 'assets/details/' + file + '.gif';
    expect(readme).toContain('](' + path + ')');
    const gif = fs.readFileSync(path);
    expect(gif.toString('ascii', 0, 3)).toBe('GIF');
    expect(gif.readUInt16LE(8)).toBeLessThanOrEqual(200);
  }
  expect(readme).toContain('](samples/preview-options.md)');
  const readmeBlocks = parseDocument(fs.readFileSync('samples/preview-options.md', 'utf8'));
  const diagrams = readmeBlocks.flatMap(block => block.kind === 'diagram' ? [block] : block.diagrams ?? []);
  expect(diagrams.length).toBeGreaterThan(0);
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), readmeBlocks);
  await expect(page.locator('[data-rendered="true"]')).toHaveCount(diagrams.length);
  await expect(page.locator('[data-rendered="error"]')).toHaveCount(0);
});

test('web links activate externally and relative links internally without navigating the preview', async ({ page }) => {
  await setup(page);
  const url = 'https://marketplace.visualstudio.com/items?itemName=zaqxen.mermaid-block-preview';
  const source = String.raw`[official VS Code Marketplace]\(https\://marketplace.visualstudio.com/items?itemName=zaqxen.mermaid-block-preview).` + '\n\n[Local](samples/details.md)';
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(source));
  const external = page.getByRole('link', { name: 'official VS Code Marketplace' });
  await external.click();
  expect(await page.evaluate(() => window.messages.at(-1))).toEqual({ type: 'openExternal', url });
  await external.focus(); await page.keyboard.press('Enter');
  expect(await page.evaluate(() => window.messages.at(-1))).toEqual({ type: 'openExternal', url });
  await page.getByRole('link', { name: 'Local', exact: true }).click();
  expect(await page.evaluate(() => window.messages.at(-1))).toEqual({ type: 'openFile', path: 'samples/details.md' });
  expect(page.url()).toBe('https://preview.test/');
});

test('raw Mermaid file blocks render with existing diagram controls', async ({ page }) => {
  await setup(page);
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument('flowchart TD\nRawStart --> RawEnd\n', undefined, true));
  await expect(page.locator('[data-rendered="true"]')).toHaveCount(1);
  await expect(page.locator('.drawing svg')).toContainText('RawStart');
  await menu(page.locator('.diagram-card'));
  await page.getByRole('menuitem', { name: 'Copy as Code' }).click();
  expect(await page.evaluate(() => window.messages.at(-1).type)).toBe('copy');
});

test('optional local cleanup sample renders every table row without changing the file', async ({ page }) => {
  const fixture = path.resolve('samples/_PENDING_TASKS.md');
  test.skip(!fs.existsSync(fixture), 'Temporary local sample is not included in the repository');
  const bytes = fs.readFileSync(fixture);
  const source = bytes.toString('utf8');
  const section = source.slice(source.indexOf('## Source-cleanup review candidates'));
  const ids = Array.from(section.matchAll(/^\| (R\d+) \|/gm), match => match[1]);
  expect(ids.length).toBeGreaterThan(0);
  await setup(page);
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(source));
  const table = page.getByRole('table').filter({ has: page.locator('th', { hasText: /^Review result$/ }) });
  await expect(table).toHaveCount(1);
  await expect(table.locator('th')).toHaveCount(7);
  await expect(table.getByRole('row')).toHaveCount(ids.length + 1);
  expect(await table.locator('tbody tr').evaluateAll(rows => rows.map(row => row.firstElementChild.textContent))).toEqual(ids);
  expect(await table.locator('tbody tr').evaluateAll(rows => rows.every(row => row.children.length === 7))).toBe(true);
  await table.locator('thead').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'artifacts/local-cleanup-table-top.png' });
  const last = table.getByRole('row').last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeVisible();
  await expect(last.getByRole('cell').first()).toHaveText(ids.at(-1));
  await page.screenshot({ path: 'artifacts/local-cleanup-table-bottom.png' });
  expect(fs.readFileSync(fixture).equals(bytes)).toBe(true);
});

test('Markdown code stays readable in both themes', async ({ page }) => {
  await setup(page);
  const source = 'The state files `deployed-revision` and `deployed-at` record the active revision. An `incomplete` marker blocks deployments. Backups contain `database.dump`, `files.tar.gz`, and `SHA256SUMS`.\n\n> Review before deployment.\n\n[Documentation](https://example.com)\n\n| File | Status |\n| --- | --- |\n| backup | Ready |\n\n```mermaid\nflowchart LR\n A[Backup] --> B[Review]\n```';
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(source));
  await expect(page.locator('[data-rendered="true"]')).toHaveCount(1);
  for (const theme of ['Light', 'Dark']) {
    await openOptions(page); await page.getByRole('button', { name: theme + ' theme', exact: true }).click();
    const contrast = await page.locator('.prose code').first().evaluate(code => {
      const rgb = colour => colour.match(/[\d.]+/g).slice(0, 3).map(Number);
      const luminance = colour => rgb(colour).map(n => n / 255).map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4).reduce((s, n, i) => s + n * [.2126, .7152, .0722][i], 0);
      const style = getComputedStyle(code), a = luminance(style.color), b = luminance(style.backgroundColor);
      return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    });
    expect(contrast).toBeGreaterThanOrEqual(4.5);
    await page.screenshot({ path: `artifacts/markdown-readability-${theme.toLowerCase()}.png`, fullPage: true });
  }
  await openOptions(page);
  await expect(page.getByRole('button', { name: 'Open in Browser', exact: true })).toHaveCount(0);
});

test('block architecture preserves grid, invisible anchors and themed rounded boxes', async ({ page }) => {
  await setup(page);
  const fixture = fs.readFileSync('samples/block-architecture.md', 'utf8');
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(fixture));
  const card = page.locator('.diagram-card');
  await expect(card).toHaveAttribute('data-rendered', 'true');
  await expect(card.locator('.drawing svg')).toContainText('EXTERNAL SERVICES');
  const svg = card.locator('.drawing svg');
  await expect(svg).toHaveAttribute('data-block-grid', 'compact');
  await expect(svg.locator('[data-block-role="hidden"]')).toHaveCount(3);
  for (const hidden of await svg.locator('[data-block-role="hidden"]').all()) await expect(hidden).toHaveCSS('opacity', '0');
  const nodes = await svg.locator('.node').evaluateAll(nodes => Object.fromEntries(nodes.map(node => {
    const id = node.id.slice(node.ownerSVGElement.id.length + 1), rect = node.querySelector(':scope > rect');
    const transform = node.transform.baseVal.consolidate().matrix;
    return [id, { x: transform.e, y: transform.f, w: rect.width.baseVal.value, h: rect.height.baseVal.value, text: node.textContent }];
  })));
  expect(nodes.FRONTEND.y).toBeCloseTo(nodes.BACKEND.y); expect(nodes.BACKEND.y).toBeCloseTo(nodes.MONGODB.y);
  expect(nodes.INGRESS.x).toBeCloseTo(nodes.BACKEND.x); expect(nodes.INGRESS.y).toBeGreaterThan(nodes.BACKEND.y);
  expect(nodes.PLATFORM.x).toBeCloseTo(nodes.EXTERNAL.x); expect(nodes.PLATFORM.w).toBeCloseTo(nodes.EXTERNAL.w);
  expect(nodes.PLATFORM_TITLE.x).toBeCloseTo(nodes.PLATFORM.x); expect(nodes.EXTERNAL_TITLE.x).toBeCloseTo(nodes.EXTERNAL.x);
  expect(nodes.EXTERNAL.y - nodes.EXTERNAL.h / 2 - nodes.PLATFORM.y - nodes.PLATFORM.h / 2).toBeLessThan(100);
  await expect(svg.locator('[id$="-PLATFORM_TITLE"] tspan')).toHaveCount(1);
  expect(await svg.locator('.node.component > rect').first().evaluate(rect => parseFloat(getComputedStyle(rect).rx))).toBeGreaterThan(0);
  const colours = [];
  for (const theme of ['Light', 'Dark']) {
    await openOptions(page); await page.getByRole('button', { name: theme + ' theme', exact: true }).click();
    const colour = await svg.locator('.node.component > rect').first().evaluate(rect => ({ fill: getComputedStyle(rect).fill, expected: getComputedStyle(rect).getPropertyValue('--diagram-node-fill').trim() }));
    const expected = colour.expected.startsWith('#') ? 'rgb(' + colour.expected.slice(1).match(/../g).map(part => parseInt(part, 16)).join(', ') + ')' : colour.expected;
    expect(colour.fill).toBe(expected); colours.push(colour.fill);
    await expect(svg.locator('.node.component tspan').first()).not.toHaveCSS('fill', 'rgb(229, 191, 117)');
  }
  expect(colours[0]).not.toBe(colours[1]);
  await page.keyboard.press('Escape');
  await page.screenshot({ path: 'artifacts/block-architecture.png', fullPage: true });
  fs.writeFileSync('artifacts/block-architecture.svg', await card.locator('.drawing svg').evaluate(svg => svg.outerHTML));
  await menu(card); await card.getByRole('menuitem', { name: 'Download as image' }).click();
  await page.waitForFunction(() => window.messages.some(m => m.type === 'download'));
  const png = Buffer.from(await page.evaluate(() => window.messages.find(m => m.type === 'download').data), 'base64');
  expect(png.subarray(0, 8)).toEqual(Buffer.from([137,80,78,71,13,10,26,10]));
  fs.writeFileSync('artifacts/block-architecture-export.png', png);
  expect(fs.readFileSync('samples/block-architecture.md', 'utf8')).toBe(fixture);
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument('```mermaid\nblock-beta\n columns 2\n A(("Circle")) B["Box"]\n A --> B\n```'));
  await expect(page.locator('.diagram-card')).toHaveAttribute('data-rendered', 'true');
  await expect(page.locator('.drawing svg')).not.toHaveAttribute('data-block-grid', 'compact');
});

test('state architecture labels use explicit line breaks in preview and PNG while copy stays exact', async ({ page }) => {
  await setup(page);
  const source = String.raw`stateDiagram-v2
    direction LR
    state "Expo/React\nNative Frontend\n(port 3000)" as Frontend
    state "FastAPI Backend\n(port 8001)" as Backend
    state "MongoDB" as MongoDB
    state "Gemini 2.5 Flash\n(AI Insights)" as Gemini
    Frontend --> Backend
    Backend --> Frontend
    Backend --> MongoDB
    MongoDB --> Backend
    Backend --> Gemini : Emergent LLM Key
`;
  const parsed = parseDocument('```mermaid\n' + source + '```');
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parsed);
  const card = page.locator('.diagram-card');
  await expect(card).toHaveAttribute('data-rendered', 'true');
  const svg = card.locator('.drawing svg');
  await expect(svg).toHaveAttribute('data-branch-layout', 'bottom');
  const layout = await svg.evaluate(svg => {
    const state = name => {
      const node = svg.querySelector(`[id*="-state-${name}-"]`);
      const matrix = node.transform.baseVal.consolidate().matrix;
      const rect = node.querySelector(':scope > rect');
      return { x: matrix.e, y: matrix.f, width: rect.width.baseVal.value, height: rect.height.baseVal.value };
    };
    const path = svg.querySelector('path[data-id="edge4"]');
    return { hub: state('Backend'), leaf: state('Gemini'), left: state('Frontend'), right: state('MongoDB'),
      start: { x: path.getPointAtLength(0).x, y: path.getPointAtLength(0).y },
      end: { x: path.getPointAtLength(path.getTotalLength()).x, y: path.getPointAtLength(path.getTotalLength()).y } };
  });
  expect(layout.leaf.x).toBeCloseTo(layout.hub.x);
  expect(layout.leaf.y).toBeGreaterThan(layout.hub.y + 60);
  expect(layout.left.y).toBeCloseTo(layout.hub.y); expect(layout.right.y).toBeCloseTo(layout.hub.y);
  expect(layout.left.height).toBeCloseTo(layout.hub.height); expect(layout.right.height).toBeCloseTo(layout.hub.height);
  expect(layout.left.width).toBeCloseTo(layout.hub.width); expect(layout.right.width).toBeCloseTo(layout.hub.width);
  const mainEdges = await svg.locator('path[data-edge="true"]').evaluateAll(paths => paths.filter(path => path.dataset.id !== 'edge4').map(path => {
    const points = JSON.parse(atob(path.dataset.points));
    return { count: points.length, y1: points[0].y, y2: points.at(-1).y, d: path.getAttribute('d') };
  }));
  expect(mainEdges).toHaveLength(4);
  for (const edge of mainEdges) { expect(edge.count).toBe(2); expect(edge.y1).toBeCloseTo(edge.y2); expect(edge.d).toMatch(/^M[^L]+L[^LQCA]+$/); }
  expect(layout.start.x).toBeCloseTo(layout.hub.x); expect(layout.end.x).toBeCloseTo(layout.hub.x);
  expect(layout.end.y).toBeGreaterThan(layout.start.y);
  await expect(svg).not.toContainText('\\n');
  fs.writeFileSync('artifacts/state-architecture.svg', await svg.evaluate(el => el.outerHTML));
  await expect(svg).toContainText('Native Frontend');
  await expect(svg).toContainText('Emergent LLM Key');
  await expect(svg.locator('.edgeLabel')).toHaveCount(1);
  await expect(svg.locator('.edgeLabel .connector-pill')).toHaveCount(1);
  for (const background of await svg.locator('.edgeLabel rect:not(.connector-pill)').all()) {
    await expect(background).toHaveCSS('stroke', 'none');
    await expect(background).toHaveCSS('fill', 'rgba(0, 0, 0, 0)');
  }
  const lines = await svg.locator('tspan').allTextContents();
  expect(lines).toContain('Expo/React'); expect(lines).toContain('Native Frontend'); expect(lines).toContain('(port 3000)');
  await page.screenshot({ path: 'artifacts/state-architecture.png' });
  await menu(card); await card.getByRole('menuitem', { name: 'Copy as Code' }).click();
  const copied = await page.evaluate(() => window.messages.filter(m => m.type === 'copy').at(-1));
  expect(copied.id).toBe(parsed[0].id); expect(parsed[0].source).toBe(source);
  await menu(card); await card.getByRole('menuitem', { name: 'Download as image' }).click();
  await page.waitForFunction(() => window.messages.some(m => m.type === 'download'));
  const png = Buffer.from(await page.evaluate(() => window.messages.find(m => m.type === 'download').data), 'base64');
  expect(png.subarray(0, 8)).toEqual(Buffer.from([137,80,78,71,13,10,26,10]));
  fs.writeFileSync('artifacts/state-architecture-export.png', png);
  // Scope the heuristic to the supported simple LR topology, never TB or
  // larger/connected leaf graphs. The rule must not depend on state names.
  for (const alternative of [source.replace('direction LR', 'direction TB'), source + '\nGemini --> Other\n']) {
    await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument('```mermaid\n' + alternative + '```'));
    await expect(page.locator('.diagram-card')).toHaveAttribute('data-rendered', 'true');
    await expect(page.locator('.drawing svg')).not.toHaveAttribute('data-branch-layout', 'bottom');
  }
  const renamed = source.replace(/Frontend/g, 'Client').replace(/Backend/g, 'Server').replace(/MongoDB/g, 'Database').replace(/Gemini/g, 'Worker');
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument('```mermaid\n' + renamed + '```'));
  await expect(page.locator('.drawing svg')).toHaveAttribute('data-branch-layout', 'bottom');
});

test('shared arrow finishing keeps graph directions and semantic relationship markers', async ({ page }) => {
  await setup(page);
  const source = ['flowchart LR\n A[First] --> B[Second]', 'flowchart TB\n A[First] --> B[Second]',
    'flowchart RL\n A[First] --> B[Second]', 'classDiagram\n Parent <|-- Child\n Owner *-- Part'].map(s => '```mermaid\n' + s + '\n```').join('\n\n');
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(source));
  await expect(page.locator('[data-rendered="true"]')).toHaveCount(4);
  for (const [index, card] of (await page.locator('.diagram-card').all()).slice(0, 3).entries()) {
    const markers = card.locator('marker[data-standard-arrow] path');
    expect(await markers.count()).toBeGreaterThan(0);
    for (const marker of await markers.all()) { await expect(marker).toHaveAttribute('d', 'M1,1 L9,5 L1,9'); await expect(marker).toHaveCSS('fill', 'none'); }
    const direction = await card.locator('path[data-edge="true"]').first().evaluate(path => {
      const a = path.getPointAtLength(0), b = path.getPointAtLength(path.getTotalLength()); return { dx: b.x - a.x, dy: b.y - a.y };
    });
    if (index === 0) expect(direction.dx).toBeGreaterThan(0);
    if (index === 1) expect(direction.dy).toBeGreaterThan(0);
    if (index === 2) expect(direction.dx).toBeLessThan(0);
  }
  const semantic = page.locator('.diagram-card').last();
  await expect(semantic.locator('marker[data-standard-arrow]')).toHaveCount(0);
  expect(await semantic.locator('marker').count()).toBeGreaterThan(0);
  const hub = 'flowchart LR\n A[Client] --> B[Server]\n B --> A\n B --> C[Database]\n C --> B\n B --> D[Worker]';
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument('```mermaid\n' + hub + '\n```'));
  await expect(page.locator('.diagram-card')).toHaveAttribute('data-rendered', 'true');
  await expect(page.locator('.drawing svg')).toHaveAttribute('data-branch-layout', 'bottom');
});

test('table sorting, column resizing and compact mode preserve content without word breaks', async ({ page }) => {
  await setup(page);
  const source = '| Name | Count |\n| --- | --- |\n| Zebra | 10 |\n| Alpha | 2 |\n| LongUnbrokenIdentifier | 1 |';
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(source));
  const table = page.getByRole('table');
  const values = () => table.locator('tbody tr').evaluateAll(rows => rows.map(row => row.cells[1].textContent));
  await table.getByRole('button', { name: 'Sort by Count' }).click();
  expect(await values()).toEqual(['1', '2', '10']);
  await expect(table.locator('th').nth(1)).toHaveAttribute('aria-sort', 'ascending');
  await page.keyboard.press('Enter');
  expect(await values()).toEqual(['10', '2', '1']);
  await expect(table.locator('th').nth(1)).toHaveAttribute('aria-sort', 'descending');
  const header = table.locator('th').first();
  const originalWidth = (await header.boundingBox()).width;
  const handle = table.getByRole('separator', { name: 'Resize Name column' });
  const box = await handle.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 100, box.y + box.height / 2); await page.mouse.up();
  expect((await header.boundingBox()).width).toBeGreaterThan(originalWidth + 50);
  await handle.focus();
  const draggedWidth = (await header.boundingBox()).width;
  await page.keyboard.press('ArrowRight');
  expect((await header.boundingBox()).width).toBeGreaterThan(draggedWidth);
  const expandedWidth = (await header.boundingBox()).width;
  const neighbour = table.locator('th').nth(1);
  const neighbourWidth = (await neighbour.boundingBox()).width;
  await handle.dblclick();
  const fittedWidth = (await header.boundingBox()).width;
  expect(fittedWidth).toBeLessThan(expandedWidth - 50);
  expect(fittedWidth).toBeGreaterThanOrEqual(60);
  expect((await neighbour.boundingBox()).width).toBeCloseTo(neighbourWidth, 0);
  expect(await table.locator('tbody td:first-child').evaluateAll(cells => cells.every(cell => cell.scrollWidth <= cell.clientWidth + 1))).toBe(true);
  expect(await values()).toEqual(['10', '2', '1']);
  await expect(header).toHaveAttribute('aria-sort', 'none');
  await handle.focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  expect((await header.boundingBox()).width).toBeCloseTo(fittedWidth, 0);
  const compact = page.getByRole('button', { name: 'Toggle compact table' });
  await table.hover();
  await expect.poll(async () => {
    const box = await compact.boundingBox(), tableBox = await table.boundingBox();
    return Math.abs(box.x + box.width + 4 - tableBox.x - tableBox.width);
  }).toBeLessThan(2);
  const before = await table.locator('td').first().evaluate(el => ({ padding: parseFloat(getComputedStyle(el).paddingTop), font: parseFloat(getComputedStyle(el).fontSize) }));
  await compact.click();
  await expect(compact).toHaveAttribute('aria-pressed', 'true');
  const after = await table.locator('td').first().evaluate(el => ({ padding: parseFloat(getComputedStyle(el).paddingTop), font: parseFloat(getComputedStyle(el).fontSize), wrap: getComputedStyle(el).overflowWrap, word: getComputedStyle(el).wordBreak }));
  expect(after.padding).toBeLessThan(before.padding); expect(after.font).toBeLessThan(before.font);
  expect(after.wrap).toBe('normal'); expect(after.word).toBe('normal');
  await handle.dblclick();
  expect((await header.boundingBox()).width).toBeLessThan(fittedWidth);
  expect(await table.locator('tbody td:first-child').evaluateAll(cells => cells.every(cell => cell.scrollWidth <= cell.clientWidth + 1))).toBe(true);
  await compact.click(); await expect(compact).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Control+f');
  await page.getByRole('textbox', { name: 'Find in preview' }).fill('Count');
  await expect(page.locator('.find-count')).toHaveText('1 / 1');
  await page.keyboard.press('Escape');
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(source));
  expect(await values()).toEqual(['10', '2', '1']);
  await page.screenshot({ path: 'artifacts/table-controls.png' });
});

test('tables with whitespace-only gaps render as one table and refresh correctly', async ({ page }) => {
  await setup(page);
  for (const eol of ['\n', '\r\n']) {
    const source = ['| ID | Kind |', ' \t ', '| --- | --- |', '\t', '', '| R001 | CSS selector |', ' ', '| R002 | CSS |'].join(eol);
    await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(source));
    await expect(page.getByRole('table')).toHaveCount(1);
    await expect(page.getByRole('row')).toHaveCount(3);
    await expect(page.getByRole('cell', { name: 'R001', exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'R002', exact: true })).toBeVisible();
  }
});

test("task checkbox states and Appearance Reload are accessible", async ({ page }) => {
  await setup(page);
  const blocks = parseDocument("[ ] **Checkbox**\n\n- [ ] Bullet + Checkbox\n\n[x]Checked\n\n[X]Checked Also\n\n[-]Checked partial");
  await page.evaluate(blocks => window.postMessage({ type: "document", blocks }, "*"), blocks);
  await expect(page.getByRole("checkbox")).toHaveCount(4);
  await expect(page.getByRole("checkbox", { name: "Checked", exact: true }).first()).toHaveText("☑");
  await expect(page.getByRole("checkbox", { name: "Unchecked", exact: true }).first()).toHaveText("☐");
  await expect(page.locator("#document")).toContainText("[-]Checked partial");
  await expect(page.locator(".task-checkbox").first()).toBeVisible();
  await openOptions(page);
  await page.getByRole("button", { name: "Reload", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Preview options" })).toBeHidden();
  expect(await page.evaluate(() => window.messages.some(m => m.type === "reload"))).toBe(true);
});

 test('pie uses pastel slices and XY colours bars while keeping lines neutral', async ({ page }) => {
  await setup(page);
  const charts = parseDocument('~~~mermaid\npie title Sales\n"One" : 40\n"Two" : 35\n"Three" : 25\n~~~\n\n~~~mermaid\nxychart-beta\n x-axis [Jan, Feb, Mar]\n y-axis "Sales" 0 --> 100\n bar [30, 60, 80]\n line [20, 50, 70]\n~~~');
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), charts);
  await expect(page.locator('[data-rendered="true"]')).toHaveCount(2);
  const pie = page.locator('.diagram-card').first();
  await expect(pie.locator('.pieCircle')).toHaveCount(3);
  const fills = await pie.locator('.pieCircle').evaluateAll(nodes => nodes.map(n => getComputedStyle(n).fill));
  expect(new Set(fills).size).toBe(3);
  for (const fill of fills) expect(fill.match(/\d+/g).slice(0,3).map(Number).every(v => v >= 176)).toBe(true);
  await expect(pie.locator('.slice').first()).toHaveCSS('fill', 'rgb(38, 50, 56)');
  const xy = page.locator('.diagram-card').nth(1);
  await expect(xy.locator('[class*="bar-plot-"] rect')).toHaveCount(3);
  await expect(xy.locator('[class*="line-plot-"] path')).toHaveCount(1);
  for (const theme of ['Light', 'Dark']) {
    await openOptions(page);
    await page.getByRole('button', { name: theme + ' theme', exact: true }).click();
    let previous;
    for (const color of ['green', 'purple']) {
      await page.getByRole('button', { name: color[0].toUpperCase() + color.slice(1), exact: true }).click();
      const colors = await xy.locator('.drawing svg').evaluate(svg => ({ bar: getComputedStyle(svg.querySelector('[class*="bar-plot-"] rect')).fill, line: getComputedStyle(svg.querySelector('[class*="line-plot-"] path')).stroke, expected: getComputedStyle(svg).getPropertyValue('--diagram-node-border').trim() }));
      expect(colors.bar).not.toBe(colors.line);
      if (previous) { expect(colors.bar).not.toBe(previous.bar); expect(colors.line).toBe(previous.line); }
      previous = colors;
      expect(await pie.locator('.pieCircle').evaluateAll(nodes => nodes.map(n => getComputedStyle(n).fill))).toEqual(fills);
    }
  }
  await page.screenshot({ path: 'artifacts/pie-xy-colours.png', fullPage: true });
});

test('Ctrl+F highlights prose and diagram text, toggles case and closes cleanly', async ({ page }) => {
  await setup(page);
  const source = 'Needle needle NEEDLE [a.b]\n\n~~~mermaid\nflowchart LR\n A[Needle] --> B[Other]\n~~~';
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument(source));
  await expect(page.locator('[data-rendered="true"]')).toHaveCount(1);
  await page.keyboard.press('Control+f');
  const bar = page.getByRole('search', { name: 'Find in preview' });
  const input = bar.getByRole('textbox');
  await expect(input).toBeFocused();
  await input.fill('Needle');
  await expect(bar.getByRole('status')).toHaveText('1 / 4');
  await expect(page.locator('.find-hit')).toHaveCount(4);
  await bar.getByRole('button', { name: 'Match case' }).click();
  await expect(bar.getByRole('button', { name: 'Match case' })).toHaveAttribute('aria-pressed', 'true');
  await expect(bar.getByRole('status')).toHaveText('1 / 2');
  await input.press('Enter');
  await expect(bar.getByRole('status')).toHaveText('2 / 2');
  await input.press('Shift+Enter');
  await expect(bar.getByRole('status')).toHaveText('1 / 2');
  await page.screenshot({ path: 'artifacts/preview-find.png', fullPage: true });
  await input.fill('[a.b]');
  await expect(bar.getByRole('status')).toHaveText('1 / 1');
  await input.fill('absent');
  await expect(bar.getByRole('status')).toHaveText('No results');
  await input.fill('Needle');
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), parseDocument('Needle **changed**'));
  await input.fill('Needle changed');
  await expect(bar.getByRole('status')).toHaveText('1 / 1');
  await input.fill('Needle');
  await input.press('Escape');
  await expect(bar).toBeHidden();
  await expect(page.locator('.find-hit')).toHaveCount(0);
  await page.keyboard.press('Control+f');
  await expect(input).toHaveValue('Needle');
  await bar.getByRole('button', { name: 'Close find' }).click();
  await expect(bar).toBeHidden();
});

test('Animate diagrams follows arrowheads and leaves colors, markers and print intact', async ({ page }) => {
  await setup(page);
  const edges = page.locator('[data-flow-direction]');
  const edge = edges.first();
  await expect(edge).toHaveCSS('animation-name', 'none');
  const paints = () => edges.evaluateAll(lines => lines.map(line => {
    const s = getComputedStyle(line);
    return [s.stroke, s.strokeWidth, s.markerStart, s.markerEnd, line.getAttribute('d')];
  }));
  const original = await paints();
  const dash = await edge.evaluate(e => getComputedStyle(e).strokeDasharray);
  await openOptions(page);
  const toggle = page.getByRole('switch', {name:'Animate diagrams'});
  await expect(toggle).toHaveAttribute('aria-checked','false');
  const preview = toggle.locator('.flow-preview').first();
  await expect(toggle).toHaveText('');
  await expect(preview).toHaveCSS('animation-name', 'preview-flow');
  await expect(edge).toHaveCSS('animation-name', 'none');
  const start = await preview.evaluate(e => getComputedStyle(e).strokeDashoffset);
  await expect.poll(() => preview.evaluate(e => getComputedStyle(e).strokeDashoffset)).not.toBe(start);
  await toggle.click();
  const band = page.locator('.flow-stripes polyline').first();
  await expect(band).toHaveCSS('animation-name','merkdown-flow');
  const offset = await band.evaluate(e => getComputedStyle(e).strokeDashoffset);
  await expect.poll(() => band.evaluate(e => getComputedStyle(e).strokeDashoffset)).not.toBe(offset);
  await expect(edge).toHaveCSS('stroke-dasharray',dash);
  await expect(page.locator('[data-motion=pole]').first()).toHaveCSS('stroke-width','2px');
  await expect(page.locator('marker path').first()).toHaveCSS('animation-name','none');
  await page.emulateMedia({media:'print'});
  await expect(page.locator('.flow-stripes').first()).toHaveCSS('display','none');
  await expect(edge).toHaveCSS('animation-name','none');
  await expect(edge).toHaveCSS('stroke-dasharray',dash);
  await page.emulateMedia({media:'screen'});
  await toggle.click();
  await expect(edge).toHaveCSS('stroke-dasharray',dash);
  await expect(edge).toHaveCSS('animation-name','none');
  expect(await paints()).toEqual(original);
});

test('arrowless lines stay static and double-ended edges alternate', async ({page}) => {
  await setup(page);
  await openOptions(page);
  await page.getByRole('switch',{name:'Animate diagrams'}).click();
  await page.evaluate(blocks => window.postMessage({type:'document',blocks},'*'),
    parseDocument('flowchart RL\n A <--> B\n B --- C\n C --> D', undefined, true));
  await expect(page.locator('[data-flow-direction="both"] + .flow-stripes polyline').first()).toHaveCSS('animation-direction','alternate');
  await expect(page.locator('.flowchart-link:not([data-flow-direction])')).toHaveCSS('animation-name','none');
  await expect(page.locator('[data-flow-direction="forward"] + .flow-stripes polyline').first()).toHaveCSS('animation-direction','normal');
});

test('floating controls are transparent until hovered or keyboard focused', async ({ page }) => {
  await setup(page);
  await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'),
    parseDocument('| A | B |\n| --- | --- |\n| One | Two |'));
  for (const name of ['Edit Markdown', 'More preview options', 'Toggle compact table']) {
    const button = page.getByRole('button', { name });
    await page.mouse.move(10, 400);
    await expect(button).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(button).toHaveCSS('opacity', '0.4');
    await button.hover();
    await expect(button).toHaveCSS('opacity', '1');
    await expect(button).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  }
  await page.mouse.move(10, 400);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Edit Markdown' })).toHaveCSS('opacity', '1');
});

test('trace one arrow per click, choose at forks and cancel on empty space', async ({page}) => {
  await setup(page);
  const graph = 'flowchart LR\n A[Alpha] --> B[Beta] --> C[Choice]\n C --> D[Delta]\n C --> E[Echo]\n F[Other] --> G[End]';
  await page.evaluate(blocks => window.postMessage({type:'document',blocks},'*'), parseDocument(graph, undefined, true));
  const node = name => page.locator('g.node').filter({hasText:name});
  const dot = page.locator('.route-pulse');
  const current = name => expect(node(name)).toHaveAttribute('data-route','current');
  await node('Alpha').click();
  await expect(dot).toHaveCount(1);
  await expect(node('Alpha')).not.toHaveCSS('filter','none');
  const x = await dot.getAttribute('cx');
  await expect.poll(() => dot.getAttribute('cx')).not.toBe(x);
  await current('Beta');
  await expect(dot).toHaveCount(0);
  await node('Beta').click();
  await current('Choice');
  await expect(page.locator('[data-route="choice"]')).toHaveCount(2);
  await node('Echo').click();
  await expect(dot).toHaveCount(1);
  await current('Echo');
  await node('Choice').click();
  await expect(dot).toHaveCount(0);
  await current('Choice');
  await node('Other').click();
  await expect(page.locator('[data-route="choice"]')).toHaveCount(0);
  await current('End');
  await node('Alpha').click();
  await expect(dot).toHaveCount(1);
  await page.locator('.viewport').click({position:{x:4,y:4}});
  await expect(page.locator('[data-route], .route-pulse')).toHaveCount(0);
});

test('state routes follow a selected branch and ignore drag gestures', async ({page}) => {
  await setup(page);
  await page.evaluate(blocks => window.postMessage({type:'document',blocks},'*'), parseDocument('stateDiagram-v2\n direction LR\n Ready --> Work\n Ready --> Cancel\n Work --> Done', undefined, true));
  const source = page.locator('g.node').filter({hasText:'Ready'});
  await source.click();
  await expect(page.locator('[data-route="choice"]')).toHaveCount(2);
  await page.locator('g.node').filter({hasText:'Work'}).click();
  await expect(page.locator('[data-route="current"]')).toHaveText('Work');
  await page.keyboard.press('Escape');
  const rect = await source.boundingBox();
  await page.mouse.move(rect.x+12, rect.y+12);
  await page.mouse.down(); await page.mouse.move(rect.x+40, rect.y+35); await page.mouse.up();
  await expect(page.locator('[data-route], .route-pulse')).toHaveCount(0);
});

test('reverse a two-headed arrow with zoom and animation enabled', async ({page}) => {
  await setup(page);
  await page.evaluate(blocks => window.postMessage({type:'document',blocks},'*'), parseDocument('flowchart LR\n A[Left] <--> B[Right]', undefined, true));
  await openOptions(page);
  await page.getByRole('switch',{name:'Animate diagrams'}).click();
  await page.keyboard.press('Escape');
  await page.locator('.viewport').press('+');
  await page.locator('g.node').filter({hasText:'Right'}).click();
  const dot = page.locator('.route-pulse');
  const start = Number(await dot.getAttribute('cx'));
  await expect.poll(async () => Number(await dot.getAttribute('cx'))).toBeLessThan(start);
  await expect(page.locator('[data-route="current"]')).toHaveText('Left');
  await expect(dot).toHaveCount(0);
  await page.mouse.click(5, 5);
  await expect(page.locator('[data-route]')).toHaveCount(0);
});

test('flowchart labels stay inline with their own arrows', async ({page}) => {
  await setup(page);
  for (const source of [
    'flowchart LR\n A[Open Markdown] --> B[Preview diagram] --> C{Ready to share?}\n C -->|Yes| D[Download PNG]\n C -->|Edit first| B',
    'flowchart TD\n A -->|Continue| B\n B -.->|Retry| A',
    'graph RL\n A -->|First| B\n A -->|Second| B',
    'flowchart BT\n A -->|Next| B',
    'flowchart LR\n A --> B\n B --> A\n B --> C\n C --> B\n B -->|Worker| D',
    'flowchart LR\n A -->|Repeat| A'
  ]) {
    await page.evaluate(blocks => window.postMessage({type:'document',blocks},'*'), parseDocument(source, undefined, true));
    const svg = page.locator('.drawing svg').first();
    await expect(svg.locator('.edgeLabel text').first()).toHaveText(source.split('|')[1]);
    const labels = await svg.evaluate(root => Array.from(root.querySelectorAll('g.edgeLabel text'), text => {
      const id = text.closest('[data-id]').dataset.id;
      const edge = Array.from(root.querySelectorAll('path[data-edge]')).find(p => p.dataset.id === id);
      const box = text.getBoundingClientRect();
      const matrix = edge.getScreenCTM();
      let distance = Infinity;
      for (let i = 0; i <= edge.getTotalLength(); i++) {
        const pt = edge.getPointAtLength(i).matrixTransform(matrix);
        distance = Math.min(distance, Math.hypot(pt.x - box.x - box.width/2, pt.y - box.y - box.height/2));
      }
      return { name:text.textContent, distance, clip:getComputedStyle(edge).clipPath };
    }));
    if (source.includes('Edit first')) {
      await openOptions(page);
      await page.getByRole('button', {name:'Light theme'}).click();
      await page.keyboard.press('Escape');
      await svg.screenshot({path:'test-results/inline-labels.png'});
      const card = page.locator('.diagram-card').first();
      await menu(card);
      await card.getByRole('menuitem', {name:'Download as image'}).click();
      await page.waitForFunction(() => window.messages.some(m => m.type === 'download'));
      const data = await page.evaluate(() => window.messages.find(m => m.type === 'download').data);
      fs.writeFileSync('test-results/inline-export.png', Buffer.from(data, 'base64'));
    }
    await expect(svg.locator('.edgeLabel .connector-pill')).toHaveCount(labels.length);
    const size = selector => svg.locator(selector).first().evaluate(el => parseFloat(getComputedStyle(el).fontSize));
    expect(await size('.edgeLabel text')).toBeCloseTo(.9 * await size('.node text'));
    await expect(svg.locator('.connector-pill').first()).toHaveCSS('opacity', '1');
    expect(labels.length).toBe((source.split('|').length - 1) / 2);
    for (const label of labels) {
      expect(label.clip).toContain('-label-');
      expect(label.distance, label.name).toBeLessThan(3);
    }
  }
});

test('crowded connector wraps between nearby nodes without losing words', async ({page}) => {
  await setup(page);
  const source = 'flowchart TD\n A --> B --> C --> D\n D -->|Additional membership expires| E\n A --> F --> G --> H --> I[Neighboring action] --> J --> K';
  await page.evaluate(blocks => window.postMessage({type:'document',blocks},'*'), parseDocument(source, undefined, true));
  const label = page.locator('.edgeLabel text').first();
  await expect(label).toHaveText('Additional membership expires');
  await expect(page.locator('[data-rendered=true]')).toHaveCount(1);
  const geometry = await label.evaluate(text => {
    const box = text.previousElementSibling.getBoundingClientRect();
    const svg = text.ownerSVGElement;
    const edge = svg.querySelector('path[data-id="L_D_E_0"]').getBoundingClientRect();
    const overlaps = Array.from(svg.querySelectorAll('g.node')).some(node => {
      const r = node.getBoundingClientRect();
      return r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top;
    });
    const last = text.querySelector('.text-inner-tspan:last-child').getBoundingClientRect();
    return {overlaps, lines:last.top > box.top + box.height / 3,
      centered:Math.abs(box.left + box.width / 2 - edge.left) < 3,
      inside:box.top > edge.top && box.bottom < edge.bottom};
  });
  expect(geometry).toEqual({overlaps:false, lines:true, centered:true, inside:true});
});

test('barber pole preserves dots, branch colours and native animation', async ({page}) => {
  await setup(page);
  await page.evaluate(blocks => window.postMessage({type:'document',blocks},'*'),
    parseDocument('flowchart LR\n A{Ready} -->|Yes| B[Send]\n A -->|No| C[Retry]\n B -.-> D[Finish]\n C e1@--> D\n e1@{ animate: true }', undefined, true));
  const dots = page.locator('.edge-pattern-dotted');
  const native = page.locator('.edge-animation-fast');
  await expect(dots).toHaveCount(1);
  const dash = await dots.evaluate(el => getComputedStyle(el).strokeDasharray);
  await expect(native).toHaveCount(1);
  await openOptions(page);
  await page.getByRole('switch',{name:'Animate diagrams'}).click();
  for (const theme of ['Dark', 'Light']) {
    await openOptions(page);
    await page.getByRole('button',{name:theme+' theme'}).click();
    await expect(page.locator('.connector-pill')).toHaveCount(2);
    for (const selector of ['.node text', '.node tspan', '.edgeLabel text', '.edgeLabel tspan']) {
      await expect(page.locator(selector).first()).toHaveCSS('font-weight','400');
    }
    await expect(page.locator('.connector-pill').first()).toHaveCSS('fill', theme === 'Dark' ? 'rgb(69, 71, 75)' : 'rgb(229, 231, 235)');
    await expect(page.locator('.node > rect').first()).toHaveCSS('fill', theme === 'Dark' ? 'rgb(77, 79, 83)' : 'rgb(237, 239, 243)');
    const borders = await page.locator('.node > rect, .connector-pill').evaluateAll(nodes =>
      nodes.map(node => getComputedStyle(node).strokeWidth));
    expect(new Set(borders)).toEqual(new Set(['0.85px']));
    await expect(page.locator('.flow-stripes')).toHaveCount(2);
    await expect(dots).toHaveCSS('stroke-dasharray',dash);
    await expect(dots).toHaveCSS('animation-name','merkdown-flow');
    await expect(native).not.toHaveAttribute('data-motion', /.+/);
    const colours = await page.locator('[data-answer]').evaluateAll(edges => edges.map(e => getComputedStyle(e).stroke));
    expect(new Set(colours).size).toBe(2);
    await page.locator('.viewport').first().screenshot({path:'artifacts/pole-'+theme+'.png'});
  }
});

test('black stripes distinguish normal and thick arrows in both themes', async ({page}) => {
  await setup(page);
  await page.evaluate(blocks => window.postMessage({type:'document',blocks},'*'),
    parseDocument('flowchart LR\n A[Start] --> B[Review] ==> C[Done]', undefined, true));
  await openOptions(page);
  await page.getByRole('button',{name:'Black',exact:true}).click();
  const toggle = page.getByRole('switch',{name:'Animate diagrams'});
  await toggle.click();
  for (const theme of ['Dark','Light']) {
    await openOptions(page);
    await page.getByRole('button',{name:theme+' theme'}).click();
    await expect(toggle.locator('.flow-preview')).toHaveCount(3);
    await expect(toggle.locator('.flow-preview').first()).toHaveCSS('stroke','rgb(0, 0, 0)');
    for (const [kind,width] of [['normal:not(.edge-thickness-thick)',2],['thick',4]]) {
      const edge = page.locator('.flowchart-link.edge-thickness-'+kind);
      await expect(edge).toHaveCSS('stroke-width',width+'px');
      await expect(edge).not.toHaveCSS('stroke','rgb(0, 0, 0)');
      const bands = page.locator('.edge-thickness-'+kind+' + .flow-stripes polyline');
      await expect(bands).toHaveCount(width);
      await expect(bands.first()).toHaveCSS('stroke','rgb(0, 0, 0)');
    }
    await page.screenshot({path:'artifacts/black-'+theme+'.png'});
  }
});
