import * as vscode from 'vscode';
import { randomBytes } from 'node:crypto';
import { parseDocument, Block } from './document';

const viewType = 'mermaidBlockPreview.markdown';

export function activate(context: vscode.ExtensionContext) {
  const panels = new Map<string, vscode.WebviewPanel>();
  const preferenceKey = 'previewAppearance';
  let preferenceWrites = Promise.resolve();
  const sendPreferences = (panel: vscode.WebviewPanel) => {
    const preferences = context.globalState?.get(preferenceKey);
    if (preferences) void panel.webview.postMessage({ type: 'preferences', ...preferences });
  };
  context.subscriptions.push(vscode.commands.registerCommand('mermaidBlockPreview.setDefault', async (resource?: vscode.Uri) => {
    try {
      const config = vscode.workspace.getConfiguration('workbench', resource);
      const associations = { ...config.get<Record<string, string>>('editorAssociations', {}) };
      for (const extension of ['md', 'markdown', 'mdown', 'mkd', 'mkdn', 'mmd', 'mermaid']) {
        const pattern = '*.' + [...extension].map(letter => `[${letter}${letter.toUpperCase()}]`).join('');
        associations[pattern] = viewType;
        associations['*.' + extension] = viewType;
      }
      const inWorkspace = !!vscode.workspace.workspaceFolders?.length;
      await config.update('editorAssociations', associations, inWorkspace ? vscode.ConfigurationTarget.Workspace : vscode.ConfigurationTarget.Global);
      void vscode.window.showInformationMessage(`Merkdown Preview is set as the default viewer for Markdown and Mermaid files ${inWorkspace ? 'in this workspace' : 'in your user settings'}. Reopen existing files to apply it.`);
    } catch {
      void vscode.window.showErrorMessage('Unable to set the default viewer. Use Open With → Configure default editor on a Markdown file.');
    }
  }));
  context.subscriptions.push(vscode.window.registerCustomEditorProvider(viewType, {
    resolveCustomTextEditor(document, panel) { setupPreview(document, panel, true); }
  }, { webviewOptions: { retainContextWhenHidden: true }, supportsMultipleEditorsPerDocument: false }));
  context.subscriptions.push(vscode.commands.registerCommand('mermaidBlockPreview.open', async (resource?: vscode.Uri) => {
    const fromExplorer = resource instanceof vscode.Uri;
    let doc: vscode.TextDocument | undefined;
    try {
      doc = fromExplorer ? await vscode.workspace.openTextDocument(resource) : vscode.window.activeTextEditor?.document;
    } catch {
      void vscode.window.showErrorMessage('Unable to open this Markdown file. Check that the file exists and is readable.'); return;
    }
    if (!doc || (doc.languageId !== 'markdown' && !/\.(md|markdown|mdown|mkd|mkdn|mmd|mermaid)$/i.test(doc.uri.path))) {
      void vscode.window.showInformationMessage('Choose a Markdown or Mermaid file, or open one in the text editor first.'); return;
    }
    const key = doc.uri.toString();
    const existing = panels.get(key);
    if (existing) { existing.reveal(fromExplorer ? existing.viewColumn : vscode.ViewColumn.Beside, !fromExplorer); return; }
    const panel = vscode.window.createWebviewPanel('mermaidBlockPreview', `zaqxen Merkdown — Markdown & Mermaid Preview: ${doc.uri.path.split('/').pop()}`, { viewColumn: fromExplorer ? vscode.ViewColumn.Active : vscode.ViewColumn.Beside, preserveFocus: !fromExplorer }, {
      retainContextWhenHidden: true
    });
    setupPreview(doc, panel);
    context.subscriptions.push(panel);
  }));

  function setupPreview(doc: vscode.TextDocument, panel: vscode.WebviewPanel, customEditor = false) {
    const key = doc.uri.toString();
    const root = vscode.Uri.joinPath(context.extensionUri, 'dist');
    const imageRoot = vscode.Uri.joinPath(doc.uri, '..');
    panel.webview.options = { enableScripts: true, enableCommandUris: false, localResourceRoots: [root, imageRoot] };
    panel.iconPath = vscode.Uri.joinPath(context.extensionUri, 'assets', 'icon.png');
    panels.set(key, panel);
    let sourceDoc = doc;
    let blocks: Block[] = [];
    let ready = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = (text = sourceDoc.getText()) => {
      blocks = parseDocument(text, source => {
        try {
          const decoded = decodeURIComponent(source.split(/[?#]/)[0]);
          if (!decoded || decoded.includes('\\') || decoded.split('/').includes('..')) return undefined;
          return panel.webview.asWebviewUri(vscode.Uri.joinPath(imageRoot, decoded)).toString();
        } catch { return undefined; }
      }, /\.(mmd|mermaid)$/i.test(sourceDoc.uri.path));
      if (ready) void panel.webview.postMessage({ type: 'document', blocks });
    };
    let disposed = false;
    let refreshVersion = 0;
    const refresh = async () => {
      const version = ++refreshVersion;
      if (sourceDoc.isDirty || sourceDoc.uri.scheme === 'untitled') { update(); return; }
      try {
        const bytes = await vscode.workspace.fs.readFile(sourceDoc.uri);
        if (!disposed && version === refreshVersion) update(sourceDoc.isDirty ? sourceDoc.getText() : Buffer.from(bytes).toString('utf8'));
      } catch {
        if (!disposed) void vscode.window.showErrorMessage('Unable to reload the preview. Check that the file exists and is readable.');
      }
    };
    const watcher = vscode.workspace.createFileSystemWatcher?.(new vscode.RelativePattern(imageRoot, sourceDoc.uri.path.split('/').pop()!));
    const scheduleRefresh = () => { clearTimeout(timer); timer = setTimeout(() => { void refresh(); }, 150); };
    const diskChange = watcher?.onDidChange(scheduleRefresh);
    const diskCreate = watcher?.onDidCreate(scheduleRefresh);
    const listener = panel.webview.onDidReceiveMessage(async message => {
      if (message?.type === 'openExternal' && typeof message.url === 'string' && blocks.some(b => b.kind === 'prose' && b.externalLinks?.includes(message.url))) {
        try {
          const url = new URL(message.url);
          if (!['https:', 'http:'].includes(url.protocol) || !url.hostname) return;
          const opened = await vscode.env.openExternal(vscode.Uri.parse(url.href));
          if (!opened) throw new Error('Browser did not open');
        } catch { void vscode.window.showErrorMessage('Unable to open the external link in your browser.'); }
      }
      if (message?.type === 'openFile' && typeof message.path === 'string' && blocks.some(b => b.kind === 'prose' && b.links?.includes(message.path))) {
        try {
          const path = decodeURIComponent(message.path.split(/[?#]/)[0]);
          if (!path || /^(?:[a-z][a-z0-9+.-]*:|[\\/])/i.test(path) || path.includes('\\')) return;
          const target = vscode.Uri.joinPath(imageRoot, path);
          await vscode.workspace.fs.stat(target);
          await vscode.commands.executeCommand('vscode.open', target);
        } catch { void vscode.window.showErrorMessage('Unable to open the linked file. Check that it exists and is readable.'); }
      }
      if (message?.type === 'reload') { clearTimeout(timer); await refresh(); }
      if (message?.type === 'ready') { ready = true; sendPreferences(panel); update(); }
      if (message?.type === 'savePreferences' && ['auto', 'dark', 'light'].includes(message.theme) && ['gray', 'blue', 'black', 'green', 'red', 'orange', 'white', 'purple'].includes(message.color)) {
        const preferences = { theme: message.theme, color: message.color, mono: message.mono === true, animate: message.animate === true };
        preferenceWrites = preferenceWrites.then(async () => {
          await context.globalState.update(preferenceKey, preferences);
          for (const preview of panels.values()) sendPreferences(preview);
        }).catch(() => { void vscode.window.showErrorMessage('Unable to save preview appearance preferences.'); });
        await preferenceWrites;
      }
      if (message?.type === 'setDefault') { await vscode.commands.executeCommand('mermaidBlockPreview.setDefault', sourceDoc.uri); }
      if (message?.type === 'edit') {
        try {
          await vscode.window.showTextDocument(sourceDoc, { viewColumn: panel.viewColumn, preserveFocus: false });
          if (!customEditor) panel.dispose();
        }
        catch (error) {
          const detail = error instanceof Error ? error.message : String(error);
          void vscode.window.showErrorMessage(`Unable to open the Markdown source editor: ${detail}`);
        }
      }
      if (message?.type === 'download' && typeof message.id === 'string') {
        const block = blocks.flatMap(b => b.kind === 'diagram' ? [b] : b.diagrams ?? []).find(b => b.id === message.id);
        if (block && typeof message.data === 'string' && message.data.length <= 32 * 1024 * 1024 && /^[A-Za-z0-9+/]+={0,2}$/.test(message.data)) {
          try {
            const bytes = Buffer.from(message.data, 'base64');
            if (!bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) throw new Error('Invalid PNG');
            const destination = await vscode.window.showSaveDialog({
              title: 'Download diagram as image', filters: { 'PNG image': ['png'] },
              defaultUri: sourceDoc.uri.scheme === 'file' ? sourceDoc.uri.with({ path: sourceDoc.uri.path.replace(/\.[^/.]+$/, '') + '-diagram.png' }) : undefined
            });
            if (destination) {
              if (!/\.png$/i.test(destination.path) || destination.toString().toLowerCase() === sourceDoc.uri.toString().toLowerCase()) throw new Error('Choose a PNG destination separate from the source.');
              await vscode.workspace.fs.writeFile(destination, bytes);
            }
            void panel.webview.postMessage({ type: 'downloaded', id: block.id, ok: true, cancelled: !destination });
          } catch {
            void vscode.window.showErrorMessage('Unable to save the diagram image. Choose a writable .png destination separate from the source file.');
            void panel.webview.postMessage({ type: 'downloaded', id: block.id, ok: false });
          }
        }
      }
      if (message?.type === 'copy' && typeof message.id === 'string') {
        const block = blocks.flatMap(b => b.kind === 'diagram' ? [b] : b.diagrams ?? []).find(b => b.id === message.id);
        if (block?.kind === 'diagram') {
          try {
            await vscode.env.clipboard.writeText(block.source);
            void panel.webview.postMessage({ type: 'copied', id: block.id, ok: true });
          } catch { void panel.webview.postMessage({ type: 'copied', id: block.id, ok: false }); }
        }
      }
    });
    const changes = vscode.workspace.onDidChangeTextDocument(event => {
      if (event.document.uri.toString() !== key) return;
      ++refreshVersion;
      sourceDoc = event.document;
      clearTimeout(timer); timer = setTimeout(update, 150);
    });
    panel.onDidDispose(() => { disposed = true; ++refreshVersion; diskChange?.dispose(); diskCreate?.dispose(); watcher?.dispose(); clearTimeout(timer); listener.dispose(); changes.dispose(); if (panels.get(key) === panel) panels.delete(key); });
    const nonce = randomBytes(24).toString('base64');
    const script = panel.webview.asWebviewUri(vscode.Uri.joinPath(root, 'webview.js'));
    const style = panel.webview.asWebviewUri(vscode.Uri.joinPath(root, 'webview.css'));
    panel.webview.html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}'; style-src ${panel.webview.cspSource} 'unsafe-inline'; img-src blob: ${panel.webview.cspSource} https: http:; font-src 'none'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none';"><link rel="stylesheet" href="${style}"></head><body><main id="document" aria-label="Markdown document preview"></main><script nonce="${nonce}" src="${script}"></script></body></html>`;
  }
}
