import { createRequire } from 'node:module';
import { mkdtemp, mkdir, readFile, writeFile, copyFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
const { createVSIX } = createRequire(import.meta.url)('@vscode/vsce');
const root = process.cwd();
// VS Code's extension Details renderer needs HTTPS media URLs. Pin these to
// the public commit whose demo assets were verified, rather than local VSIX paths.
const detailsRevision = 'dc48f042c4fbe878f3332cfa22c22e39d4e1b648';
const baseImagesUrl = `https://raw.githubusercontent.com/zaqxen/Mermaid-Viewer/${detailsRevision}/`;
const baseContentUrl = `https://github.com/zaqxen/Mermaid-Viewer/blob/${detailsRevision}/`;
const tempRoot = await realpath(tmpdir());
const stage = await mkdtemp(path.join(tempRoot, 'mermaid-block-preview-'));
try {
  const manifest = JSON.parse(await readFile('package.json', 'utf8'));
  // Everything runs from bundled output; development-only metadata stays here.
  delete manifest.scripts;
  delete manifest.devDependencies;
  delete manifest.dependencies;
  await writeFile(path.join(stage, 'package.json'), JSON.stringify(manifest, null, 2));
  const demos = ['follow-route', 'animated-arrows', 'fit-columns', 'sort-rows', 'compact-table', 'find-preview', 'diagram-colors', 'switch-theme']
    .map(name => 'assets/details/' + name + '.gif');
  demos.push('assets/details/publishing.png');
  for (const file of ['README.md', 'TESTING.md', 'CHANGELOG.md', 'LICENSE', 'assets/icon.png', 'assets/icon.svg', ...demos, 'samples/mermaid_flowchart_showcase_2.md', 'samples/publishing.md', 'samples/preview-options.md', 'assets/details/preview.gif', 'assets/details/dark.png', 'assets/details/light.png', 'assets/details/png-menu.png', 'assets/details/diagram-export.png', 'assets/details/vertical-colors.gif', 'samples/vertical.md', 'samples/details.md', 'samples/renewal.md', 'dist/extension.js', 'dist/webview.js', 'dist/webview.css', 'dist/THIRD_PARTY_NOTICES.txt']) {
    const destination = path.join(stage, file);
    await mkdir(path.dirname(destination), { recursive: true });
    if (file === 'README.md') {
      // These demos postdate the pinned gallery. Resolve only the new links on main.
      let readme = await readFile(path.join(root, file), 'utf8');
      for (const demo of demos) {
        readme = readme.replace('](' + demo + ')', '](https://raw.githubusercontent.com/zaqxen/Mermaid-Viewer/main/' + demo + ')');
      }
      await writeFile(destination, readme
        .replace('](samples/publishing.md)', '](https://github.com/zaqxen/Mermaid-Viewer/blob/main/samples/publishing.md)')
        .replace('](samples/preview-options.md)', '](https://github.com/zaqxen/Mermaid-Viewer/blob/main/samples/preview-options.md)'));
    } else await copyFile(path.join(root, file), destination);
  }
  const output = path.join(root, `${manifest.name}-${manifest.version}.vsix`);
  await createVSIX({ cwd: stage, packagePath: output, dependencies: false, baseImagesUrl, baseContentUrl, rewriteRelativeLinks: true });
  console.log(`Created ${output}`);
} finally {
  // Delete only the freshly generated, verified temporary staging directory.
  const resolved = await realpath(stage);
  if (path.dirname(resolved) !== tempRoot || !path.basename(resolved).startsWith('mermaid-block-preview-')) throw new Error('Unexpected staging path');
  await rm(resolved, { recursive: true, force: true });
}
