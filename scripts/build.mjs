import { build } from 'esbuild';
import { mkdir, copyFile, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
await mkdir('dist', { recursive: true });
const host = await build({ entryPoints: ['src/extension.ts'], bundle: true, platform: 'node', target: 'node18', external: ['vscode'], outfile: 'dist/extension.js', metafile: true });
const web = await build({ entryPoints: ['src/webview.ts'], bundle: true, platform: 'browser', target: 'chrome120', outfile: 'dist/webview.js', legalComments: 'eof', metafile: true });
await build({ entryPoints: ['src/document.ts'], bundle: true, platform: 'node', target: 'node18', outfile: 'dist/document.cjs' });
await copyFile('src/webview.css', 'dist/webview.css');
const packages = new Set();
for (const input of [...Object.keys(host.metafile.inputs), ...Object.keys(web.metafile.inputs)]) {
  const match = input.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//);
  if (match) packages.add(match[1]);
}
const notices = ['Bundled third-party software licenses\n'];
for (const directory of [...packages].sort()) {
  const pkg = JSON.parse(await readFile(path.join(directory, 'package.json'), 'utf8'));
  notices.push(`\n===== ${pkg.name} ${pkg.version} (${pkg.license ?? 'see below'}) =====\n`);
  for (const file of await readdir(directory)) {
    if (/^(licen[cs]e|copying|notice)(\.|$)/i.test(file)) {
      try { notices.push(await readFile(path.join(directory, file), 'utf8')); } catch {}
    }
  }
}
await writeFile('dist/THIRD_PARTY_NOTICES.txt', notices.join('\n'));
