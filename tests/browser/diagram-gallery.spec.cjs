const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const { parseDocument } = require('../../dist/document.cjs');
const directory = path.resolve('samples/diagrams');

for (const file of fs.readdirSync(directory).filter(file => file.endsWith('.md') && file !== 'README.md').sort()) {
  test(`diagram gallery: ${file}`, async ({ page }) => {
    const source = fs.readFileSync(path.join(directory, file), 'utf8');
    const blocks = parseDocument(source);
    await page.route('https://gallery.test/**', route => {
      const pathname = new URL(route.request().url()).pathname;
      if (pathname === '/webview.js') return route.fulfill({ path: path.resolve('dist/webview.js'), contentType: 'application/javascript' });
      if (pathname === '/webview.css') return route.fulfill({ path: path.resolve('dist/webview.css'), contentType: 'text/css' });
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'nonce-test\'; style-src https://gallery.test \'unsafe-inline\'; img-src blob:; font-src \'none\';"><link rel="stylesheet" href="/webview.css"></head><body class="vscode-dark" style="--vscode-font-size:14px"><main id="document"></main><script nonce="test" src="/webview.js"></script></body></html>' });
    });
    await page.addInitScript(() => { window.messages = []; window.acquireVsCodeApi = () => ({ postMessage: message => window.messages.push(message), getState: () => undefined, setState: () => {} }); });
    await page.goto('https://gallery.test/');
    await page.waitForFunction(() => window.messages.some(message => message.type === 'ready'));
    await page.evaluate(blocks => window.postMessage({ type: 'document', blocks }, '*'), blocks);
    const card = page.locator('.diagram-card');
    await expect(card).toHaveCount(1);
    await expect(card).toHaveAttribute('data-rendered', /^(true|error)$/);
    const error = await card.locator('.error').count() ? await card.locator('.error').textContent() : null;
    const status = await card.getAttribute('data-rendered');
    fs.mkdirSync('artifacts/diagram-gallery', { recursive: true });
    fs.writeFileSync(`artifacts/diagram-gallery/${file.replace('.md', '.json')}`, JSON.stringify({ file, status, error }, null, 2));
    await page.screenshot({ path: `artifacts/diagram-gallery/${file.replace('.md', '.png')}`, fullPage: true });
    if (status === 'true') fs.writeFileSync(`artifacts/diagram-gallery/${file.replace('.md', '.svg')}`, await card.locator('.drawing svg').first().evaluate(svg => svg.outerHTML));
    expect(status, error || file).toBe('true');
    const bounds = await card.locator('.drawing svg').first().evaluate(svg => {
      const bbox = svg.getBBox();
      return { w: svg.viewBox.baseVal.width || bbox.width, h: svg.viewBox.baseVal.height || bbox.height,
        hasViewBox: svg.hasAttribute('viewBox'), text: Array.from(svg.querySelectorAll('text')).map(text => text.textContent).join('').length };
    });
    fs.writeFileSync(`artifacts/diagram-gallery/${file.replace('.md', '.json')}`, JSON.stringify({ file, status, error, bounds }, null, 2));
    expect(bounds.w).toBeGreaterThan(0); expect(bounds.h).toBeGreaterThan(0); expect(bounds.text).toBeGreaterThan(0);
    if (file === 'tree-view.md') {
      const geometry = await card.locator('.drawing svg').first().evaluate(svg => ({
        rows: svg.querySelectorAll('.tree-row').length,
        labels: svg.querySelectorAll('.treeView-node-label').length,
        connectors: svg.querySelectorAll('.tree-connector').length,
        labelsInside: Array.from(svg.querySelectorAll('.treeView-node-label')).every(label => {
          const bounds = svg.getBoundingClientRect(), text = label.getBoundingClientRect();
          return text.left >= bounds.left && text.right <= bounds.right && text.top >= bounds.top && text.bottom <= bounds.bottom;
        })
      }));
      expect(geometry.rows).toBe(6); expect(geometry.labels).toBe(6);
      expect(geometry.connectors).toBe(5); expect(geometry.labelsInside).toBe(true);
    }
    for (const theme of ['Light', 'Dark']) {
      const options = page.getByRole('button', { name: 'More preview options' });
      if (await options.getAttribute('aria-expanded') !== 'true') await options.click();
      await page.getByRole('button', { name: theme + ' theme', exact: true }).click();
      if (await options.getAttribute('aria-expanded') === 'true') await options.click();
      const checks = await card.locator('.drawing svg').first().evaluate(svg => {
        const rgb = value => value.match(/[\d.]+/g)?.slice(0, 3).map(Number);
        const lum = value => rgb(value).map(x => x / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((s, x, i) => s + x * [.2126, .7152, .0722][i], 0);
        const ratio = (a, b) => (Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05);
        const probe = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); probe.style.fill = 'var(--diagram-bg)'; svg.append(probe);
        const canvas = getComputedStyle(probe).fill; probe.remove();
        const c4 = Array.from(svg.querySelectorAll('g.c4-shape')).flatMap(node => {
          const rect = node.querySelector(':scope > rect'); if (!rect) return [];
          const fill = getComputedStyle(rect).fill, stroke = getComputedStyle(rect).stroke;
          const texts = Array.from(node.querySelectorAll('text')).filter(t => t.textContent.trim());
          return [{ id: node.id, fill, stroke, canvas, text: Math.min(...texts.map(text => ratio(getComputedStyle(text).fill, fill))), border: ratio(stroke, canvas) }];
        });
        const edgeBackgrounds = Array.from(svg.querySelectorAll('rect.connector-pill')).map(rect => {
          const text = rect.nextElementSibling;
          return { radius:rect.rx.baseVal.value, contrast:ratio(getComputedStyle(text).fill, getComputedStyle(rect).fill) };
        });
        const arrowShapes = Array.from(svg.querySelectorAll('marker[data-standard-arrow] path')).map(path => path.getAttribute('d'));
        const pastelContrast = Array.from(svg.querySelectorAll('text.cynefinItemText')).map(text => ratio(getComputedStyle(text).fill, getComputedStyle(text.parentElement.querySelector('rect')).fill));
        return { c4, edgeBackgrounds, arrowShapes, pastelContrast };
      });
      for (const node of checks.c4) { expect(node.text, JSON.stringify({ theme, ...node })).toBeGreaterThanOrEqual(4.49); expect(node.border, JSON.stringify({ theme, ...node })).toBeGreaterThanOrEqual(2.99); }
      for (const pill of checks.edgeBackgrounds) { expect(pill.radius).toBeGreaterThan(0); expect(pill.contrast).toBeGreaterThanOrEqual(4.49); }
      for (const shape of checks.arrowShapes) expect(['M1,1 L9,5 L1,9', 'M9,1 L1,5 L9,9']).toContain(shape);
      for (const ratio of checks.pastelContrast) expect(ratio).toBeGreaterThanOrEqual(4.49);
      await page.screenshot({ path: `artifacts/diagram-gallery/${file.replace('.md', '-' + theme.toLowerCase() + '.png')}`, fullPage: true });
    }
    if (['block.md', 'c4-context.md', 'cynefin.md', 'tree-view.md', 'mindmap.md'].includes(file)) {
      await card.hover();
      await card.getByRole('button', { name: 'More diagram actions', exact: true }).click();
      await card.getByRole('menuitem', { name: 'Download as image', exact: true }).click();
      await page.waitForFunction(() => window.messages.some(message => message.type === 'download'));
      const png = Buffer.from(await page.evaluate(() => window.messages.find(message => message.type === 'download').data), 'base64');
      expect(png.subarray(0, 8)).toEqual(Buffer.from([137,80,78,71,13,10,26,10]));
      fs.writeFileSync(`artifacts/diagram-gallery/${file.replace('.md', '-export.png')}`, png);
    }
    expect(fs.readFileSync(path.join(directory, file), 'utf8')).toBe(source);
  });
}
