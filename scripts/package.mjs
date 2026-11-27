import { createRequire } from 'node:module';
import { mkdtemp, mkdir, readFile, writeFile, copyFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
const { createVSIX } = createRequire(import.meta.url)('@vscode/vsce');
const root = process.cwd();
// VS Code's extension Details renderer needs HTTPS media URLs. Pin these to
// the public commit whose demo assets were verified, rather than local VSIX paths.
const detailsRevision = 'f3e0d249e6117c91d25b8f52d53ae68d314bd904';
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
  for (const file of ['README.md', 'TESTING.md', 'CHANGELOG.md', 'LICENSE', 'assets/icon.png', 'assets/icon.svg', 'assets/details/preview.gif', 'assets/details/dark.png', 'assets/details/light.png', 'assets/details/png-menu.png', 'assets/details/diagram-export.png', 'assets/details/vertical-colors.gif', 'samples/vertical.md', 'samples/details.md', 'samples/diagrams.md', 'samples/renewal.md', 'dist/extension.js', 'dist/webview.js', 'dist/webview.css', 'dist/THIRD_PARTY_NOTICES.txt']) {
    const destination = path.join(stage, file);
    await mkdir(path.dirname(destination), { recursive: true });
    await copyFile(path.join(root, file), destination);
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
