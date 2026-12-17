const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const path = require('node:path');

test('extension bridge reads unsaved text, copies exact body, preserves editor focus and disposes listeners', async () => {
  let command, receive, change, dispose, options, shown, configurationChanged, diskChanged;
  let watcherDisposed = 0;
  let clipboard = '';
  const messages = [];
  let text = '```mermaid\r\nflowchart LR\r\n  A --> B  \r\n```\r\n';
  const uri = { path: '/sample.md', toString: () => 'file:///sample.md' };
  const document = { uri, languageId: 'markdown', getText: () => text, isDirty: true };
  let disposed = 0;
  const subscription = () => ({ dispose: () => disposed++ });
  const panel = {
    webview: { cspSource: 'vscode-webview:', asWebviewUri: uri => 'vscode-webview:' + uri.path,
      onDidReceiveMessage: cb => { receive = cb; return subscription(); },
      postMessage: message => { messages.push(message); return Promise.resolve(true); } },
    onDidDispose: cb => { dispose = cb; }, reveal: (...args) => { shown = args; }, dispose: () => {}
  };
  const vscode = {
    commands: { registerCommand: (name, cb) => { if (name === 'mermaidBlockPreview.open') command = cb; return subscription(); } },
    RelativePattern: class RelativePattern {},
    Uri: class Uri { static joinPath(uri, ...parts) { return { path: uri.path + '/' + parts.join('/') }; } },
    ViewColumn: { Beside: 2 }, env: { clipboard: { writeText: async value => { clipboard = value; } } },
    window: { registerCustomEditorProvider: () => subscription(), activeTextEditor: { document }, showInformationMessage: () => {},
      createWebviewPanel: (...args) => { options = args; return panel; } },
    workspace: { createFileSystemWatcher: () => ({ onDidChange: cb => { diskChanged = cb; return { dispose() {} }; }, onDidCreate: () => ({ dispose() {} }), dispose: () => watcherDisposed++ }), getConfiguration: () => ({ inspect: () => undefined, get: () => ({}) }), onDidChangeConfiguration: cb => { configurationChanged = cb; return subscription(); }, onDidChangeTextDocument: cb => { change = cb; return subscription(); } }
  };
  const exports = {};
  const localRequire = createRequire(path.resolve('dist/extension.js'));
  const sandbox = { exports, module: { exports }, require: name => name === 'vscode' ? vscode : localRequire(name), setTimeout, clearTimeout, console, Buffer };
  vm.runInNewContext(fs.readFileSync('dist/extension.js', 'utf8'), sandbox);
  const storedPreferences = new Map();
  const context = { subscriptions: [], extensionUri: { path: '/extension' }, globalState: { get: key => storedPreferences.get(key), update: async (key, value) => storedPreferences.set(key, value) } };
  sandbox.module.exports.activate(context);
  await command();
  assert.equal(options[2].preserveFocus, true);
  assert.equal(panel.webview.options.enableCommandUris, false);
  assert.equal(panel.webview.options.localResourceRoots.length, 2);
  assert.match(panel.webview.html, /default-src 'none'/);
  assert.match(panel.webview.html, /connect-src 'none'/);
  await receive({ type: 'ready' });
  const first = messages.at(-1).blocks[0];
  await receive({ type: 'copy', id: first.id });
  assert.equal(clipboard, 'flowchart LR\r\n  A --> B  \r\n');
  assert.equal(document.isDirty, true); // Preview never edits or saves this unsaved source.
  assert.equal(document.getText(), text);
  const original = text;
  text = 'Unsaved prose\r\n\r\n' + text;
  change({ document });
  await new Promise(resolve => setTimeout(resolve, 200));
  assert.equal(messages.at(-1).blocks[1].id, first.id);
  assert.equal(messages.at(-1).blocks[0].kind, 'prose');
  await receive({ type: 'copy', id: 'untrusted-id', source: 'not copied' });
  assert.equal(clipboard, original.slice('```mermaid\r\n'.length, -'```\r\n'.length));
  await command(); assert.deepEqual(Array.from(shown), [2, true]);
  const openedFiles = [];
  vscode.workspace.fs = { stat: async () => ({ type: 1 }) };
  vscode.commands.executeCommand = async (command, uri) => openedFiles.push([command, uri.path]);
  text = '[sample](samples/details.md)';
  change({ document });
  await new Promise(resolve => setTimeout(resolve, 200));
  await receive({ type: 'openFile', path: 'samples/details.md' });
  assert.equal(openedFiles.length, 1);
  assert.equal(openedFiles[0][0], 'vscode.open');
  assert.match(openedFiles[0][1], /samples\/details\.md$/);
  await receive({ type: 'openFile', path: 'command:untrusted' });
  assert.equal(openedFiles.length, 1);
  document.isDirty = false;
  vscode.workspace.fs.readFile = async () => Buffer.from('External disk update');
  diskChanged();
  await new Promise(resolve => setTimeout(resolve, 200));
  assert.match(messages.at(-1).blocks[0].html, /External disk update/);
  await receive({ type: 'reload' });
  assert.match(messages.at(-1).blocks[0].html, /External disk update/);
  document.isDirty = true;
  await receive({ type: 'reload' });
  assert.match(messages.at(-1).blocks[0].html, /sample/);
  dispose(); assert.equal(disposed, 2); assert.equal(watcherDisposed, 1);
  for (const theme of ['light', 'dark', 'auto']) {
    await receive({ type: 'savePreferences', theme, color: 'green', mono: true, animate: true });
    assert.equal(storedPreferences.get('previewAppearance').theme, theme);
    sandbox.module.exports.activate(context);
    await command(); await receive({ type: 'ready' });
    const restored = messages.filter(m => m.type === 'preferences').at(-1);
    assert.equal(restored.theme, theme); assert.equal(restored.color, 'green'); assert.equal(restored.mono, true); assert.equal(restored.animate, true);
  }
  await receive({ type: 'savePreferences', theme: 'invalid', color: 'invalid' });
  assert.equal(storedPreferences.get('previewAppearance').theme, 'auto');
});

test('Explorer opens the selected file preview first; editing is explicit and failures stay contained', async () => {
  let command, receive, creation, revealed, openedEditor;
  let reads = 0, creates = 0, savedBytes, savedUri, dialogOptions;
  const messages = [], errors = [];
  class Uri {
    constructor(path) { this.path = path; }
    toString() { return 'file://' + this.path; }
    static joinPath(uri, ...parts) { return new Uri(uri.path + '/' + parts.join('/')); }
  }
  const selectedUri = new Uri('/folder with spaces/selected.MD');
  let saveUri = new Uri('/export/diagram.png');
  const body = '```mermaid\nflowchart LR\n A-->B\n```\n';
  const selected = { uri: selectedUri, languageId: 'markdown', isDirty: false, getText: () => body };
  const panel = {
    viewColumn: 1,
    webview: { cspSource: 'vscode-webview:', asWebviewUri: uri => uri.toString(),
      onDidReceiveMessage: cb => { receive = cb; return { dispose() {} }; },
      postMessage: async message => { messages.push(message); return true; } },
    onDidDispose() {}, dispose() {}, reveal: (...args) => { revealed = args; }
  };
  const vscode = {
    Uri, ViewColumn: { Active: -1, Beside: 2 },
    commands: { registerCommand: (name, cb) => { if (name === 'mermaidBlockPreview.open') command = cb; return { dispose() {} }; } },
    window: {
      registerCustomEditorProvider: () => ({ dispose() {} }),
      activeTextEditor: { document: { languageId: 'javascript', uri: new Uri('/unrelated.js') } },
      showInformationMessage: message => errors.push(message), showErrorMessage: message => errors.push(message),
      showSaveDialog: async options => { dialogOptions = options; return saveUri; },
      createWebviewPanel: (...args) => { creates++; creation = args; return panel; },
      showTextDocument: async (...args) => { openedEditor = args; }
    },
    workspace: {
      getConfiguration: () => ({ inspect: () => undefined, get: () => ({}) }),
      fs: { writeFile: async (uri, bytes) => { savedUri = uri; savedBytes = bytes; } },
      openTextDocument: async uri => { reads++; if (uri !== selectedUri) throw new Error('unreadable'); return selected; },
      onDidChangeConfiguration: () => ({ dispose() {} }), onDidChangeTextDocument: () => ({ dispose() {} })
    }
  };
  const exports = {}, localRequire = createRequire(path.resolve('dist/extension.js'));
  const sandbox = { exports, module: { exports }, require: name => name === 'vscode' ? vscode : localRequire(name), setTimeout, clearTimeout, console, Buffer };
  vm.runInNewContext(fs.readFileSync('dist/extension.js', 'utf8'), sandbox);
  sandbox.module.exports.activate({ subscriptions: [], extensionUri: new Uri('/extension') });
  await command(selectedUri);
  assert.equal(reads, 1);
  assert.equal(creation[2].viewColumn, -1);
  assert.equal(creation[2].preserveFocus, false);
  assert.equal(openedEditor, undefined, 'preview-first must not show a source editor');
  await receive({ type: 'ready' });
  assert.equal(messages.at(-1).blocks[0].source, 'flowchart LR\n A-->B\n');
  const blockId = messages.at(-1).blocks[0].id;
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==', 'base64');
  await receive({ type: 'download', id: blockId, data: png.toString('base64') });
  assert.equal(savedUri, saveUri); assert.deepEqual(savedBytes, png);
  assert.equal(dialogOptions.filters['PNG image'][0], 'png');
  assert.equal(messages.at(-1).type, 'downloaded'); assert.equal(messages.at(-1).ok, true);
  savedBytes = undefined; saveUri = undefined;
  await receive({ type: 'download', id: blockId, data: png.toString('base64') });
  assert.equal(savedBytes, undefined, 'cancelling the dialog must not write a file');
  assert.equal(messages.at(-1).cancelled, true);
  saveUri = selectedUri;
  await receive({ type: 'download', id: blockId, data: png.toString('base64') });
  assert.equal(savedBytes, undefined, 'an image export cannot overwrite its Markdown source');
  assert.equal(messages.at(-1).ok, false);
  await receive({ type: 'download', id: blockId, data: Buffer.from('not PNG').toString('base64') });
  assert.equal(messages.at(-1).ok, false);
  assert.equal(savedBytes, undefined, 'invalid image data must not be saved');
  await command(selectedUri);
  assert.equal(creates, 1, 'reuse the existing panel');
  assert.deepEqual(Array.from(revealed), [1, false]);
  await receive({ type: 'edit', uri: 'file:///unrelated.js' });
  assert.equal(openedEditor[0], selected, 'only the bound Markdown source can be edited');
  assert.equal(openedEditor[1].viewColumn, panel.viewColumn);
  assert.equal(openedEditor[1].preserveFocus, false);
  assert.equal(selected.isDirty, false);
  assert.equal(selected.getText(), body);
  await command(new Uri('/missing.md'));
  assert.equal(creates, 1);
  assert.match(errors.at(-1), /Unable to open/);
  const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(manifest.displayName, 'Merkdown Preview');
  assert.equal(manifest.icon, 'assets/icon.png');
  assert.equal(manifest.contributes.commands[0].title, 'zaqxen Merkdown — Markdown & Mermaid Preview: Open Preview');
  const icon = fs.readFileSync(manifest.icon);
  assert.equal(icon.readUInt32BE(16), 256); assert.equal(icon.readUInt32BE(20), 256);
  const menu = manifest.contributes.menus['explorer/context'][0];
  assert.equal(menu.command, 'mermaidBlockPreview.open');
  assert.match(menu.when, /!explorerResourceIsFolder/);
  assert.equal(manifest.contributes.commands[0].enablement, undefined, 'unrelated active editors must not disable the Explorer action');
});

test('default viewer action preserves other associations and custom editor reads live source', async () => {
  const commands = new Map(), messages = [], notices = [];
  let associations = {}, configurationChanged, inspected;
  let provider, receive, change, updated, folders, opened, failOpen = false, fail = false;
  const source = { uri: { path: '/D:/Projects/Notes/a.md', toString: () => 'file:///D:/Projects/Notes/a.md' }, getText: () => '```mermaid\nA-->B\n```' };
  const subscription = () => ({ dispose() {} });
  const panel = { viewColumn: 3, webview: { asWebviewUri: () => 'local', cspSource: 'local',
    onDidReceiveMessage: cb => { receive = cb; return subscription(); },
    postMessage: async value => messages.push(value) }, onDidDispose() {} };
  const vscode = {
    languages: { match: ({ pattern }) => {
      throw new Error('Editor associations must use direct glob matching, not language selectors');
    } },
    ConfigurationTarget: { Global: 1, Workspace: 2 },
    Uri: { joinPath: () => ({ path: '/dist' }) },
    commands: { registerCommand: (name, cb) => { commands.set(name, cb); return subscription(); },
      executeCommand: name => commands.get(name)() },
    window: { registerCustomEditorProvider: (name, value) => { assert.equal(name, 'mermaidBlockPreview.markdown'); provider = value; return subscription(); },
      showInformationMessage: message => notices.push(message), showErrorMessage: message => notices.push(message),
      showTextDocument: async (...args) => {
        if (failOpen) throw new Error('cannot open editor');
        opened = args;
      } },
    workspace: { get workspaceFolders() { return folders; },
      getConfiguration: section => { assert.equal(section, 'workbench'); return {
        inspect: () => inspected,
        get: () => ({ '*.csv': 'other.csv', '*.md': 'other.markdown', ...associations }),
        update: async (...args) => { if (fail) throw new Error('read only'); updated = args; }
      }; }, onDidChangeConfiguration: cb => { configurationChanged = cb; return subscription(); }, onDidChangeTextDocument: cb => { change = cb; return subscription(); } }
  };
  const exports = {}, localRequire = createRequire(path.resolve('dist/extension.js'));
  const sandbox = { exports, module: { exports }, require: name => name === 'vscode' ? vscode : localRequire(name), setTimeout, clearTimeout, console, Buffer };
  vm.runInNewContext(fs.readFileSync('dist/extension.js', 'utf8'), sandbox);
  sandbox.module.exports.activate({ subscriptions: [], extensionUri: {} });
  await commands.get('mermaidBlockPreview.setDefault')();
  assert.equal(updated[0], 'editorAssociations'); assert.equal(updated[2], 1);
  assert.equal(updated[1]['*.csv'], 'other.csv');
  assert.match(notices.at(-1), /is set as the default viewer for Markdown and Mermaid files/);
  assert.equal(updated[1]['*.md'], 'mermaidBlockPreview.markdown');
  assert.equal(updated[1]['*.[mM][dD]'], 'mermaidBlockPreview.markdown');
  folders = [{}]; await commands.get('mermaidBlockPreview.setDefault')(); assert.equal(updated[2], 2);
  associations = { ...updated[1] };
  await commands.get('mermaidBlockPreview.setDefault')();
  assert.match(notices.at(-1), /is set as the default viewer for Markdown and Mermaid files/);
  assert.equal(updated[1]['*.md'], 'mermaidBlockPreview.markdown');
  assert.equal(updated[1]['*.[mM][dD]'], 'mermaidBlockPreview.markdown');
  assert.equal(updated[1]['*.csv'], 'other.csv');
  associations = {};
  fail = true; await commands.get('mermaidBlockPreview.setDefault')(); assert.match(notices.at(-1), /Unable to set/);
  provider.resolveCustomTextEditor(source, panel);
  await receive({ type: 'ready' }); assert.equal(messages.at(-1).blocks[0].source, 'A-->B\n');
  assert.equal(messages.some(m => m.type === 'defaultStatus'), false);
  source.getText = () => 'Changed without saving'; change({ document: source });
  await new Promise(resolve => setTimeout(resolve, 200));
  assert.match(messages.at(-1).blocks[0].html, /Changed without saving/);
  await receive({ type: 'edit', uri: 'file:///unrelated.md' });
  assert.equal(opened[0], source, 'edit opens the bound live document even if another tab is active');
  assert.equal(opened[1].viewColumn, 3);
  assert.equal(opened[1].preserveFocus, false);
  assert.equal(source.getText(), 'Changed without saving');
  failOpen = true;
  await receive({ type: 'edit' });
  assert.match(notices.at(-1), /Unable to open the Markdown source editor/);
  assert.match(notices.at(-1), /cannot open editor/);
  const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const editor = manifest.contributes.customEditors[0];
  assert.equal(editor.displayName, 'Merkdown Preview'); assert.equal(editor.viewType, 'mermaidBlockPreview.markdown'); assert.equal(editor.priority, 'option');
  assert.equal(editor.selector.length, 7);
  const shortcut = manifest.contributes.keybindings.find(binding => binding.key === 'ctrl+shift+v');
  assert.equal(shortcut.command, 'mermaidBlockPreview.open');
  assert.equal(shortcut.mac, 'cmd+shift+v');
  assert.match(shortcut.when, /editorLangId == markdown.*mmd\|mermaid.*editorTextFocus/);
});

test('host routes only document web links externally and raw Mermaid documents retain source on live updates', async () => {
  let provider, receive, changed;
  let text = '[Web](https://example.com/path?q=1) [Local](notes.md)';
  const doc = { uri: { path: '/notes.md', toString: () => 'file:///notes.md' }, getText: () => text };
  const messages = [], external = [], internal = [];
  const subscription = () => ({ dispose() {} });
  const panel = { webview: { cspSource: 'local', asWebviewUri: () => 'local', onDidReceiveMessage: cb => { receive = cb; return subscription(); }, postMessage: m => messages.push(m) }, onDidDispose() {} };
  const vscode = {
    Uri: { parse: url => ({ toString: () => url }), joinPath: (base, ...parts) => ({ path: base.path + '/' + parts.join('/') }) },
    commands: { registerCommand: subscription, executeCommand: (...args) => internal.push(args) },
    env: { openExternal: async uri => { external.push(uri.toString()); return true; } },
    window: { registerCustomEditorProvider: (_, p) => { provider = p; return subscription(); }, showErrorMessage: m => { throw Error(m); } },
    workspace: { fs: { stat: async () => ({}) }, onDidChangeTextDocument: cb => { changed = cb; return subscription(); } }
  };
  const localRequire = createRequire(path.resolve('dist/extension.js'));
  const sandbox = { module: { exports: {} }, require: name => name === 'vscode' ? vscode : localRequire(name), setTimeout, clearTimeout, Buffer, URL };
  vm.runInNewContext(fs.readFileSync('dist/extension.js', 'utf8'), sandbox);
  sandbox.module.exports.activate({ subscriptions: [], extensionUri: { path: '/extension' } });
  provider.resolveCustomTextEditor(doc, panel);
  await receive({ type: 'ready' });
  await receive({ type: 'openExternal', url: 'https://example.com/path?q=1' });
  await receive({ type: 'openExternal', url: 'https://unlisted.test/' });
  await receive({ type: 'openExternal', url: 'command:unsafe' });
  assert.deepEqual(external, ['https://example.com/path?q=1']);
  await receive({ type: 'openFile', path: 'notes.md' });
  assert.equal(internal.at(-1)[0], 'vscode.open');
  for (const extension of ['mmd', 'MERMAID']) {
    doc.uri.path = '/diagram.' + extension;
    text = 'flowchart TD\r\n A --> B\r\n';
    provider.resolveCustomTextEditor(doc, panel);
    await receive({ type: 'ready' });
    assert.equal(messages.at(-1).blocks[0].kind, 'diagram');
    assert.equal(messages.at(-1).blocks[0].source, text);
    text = 'flowchart TD\n A --> Changed\n';
    changed({ document: doc });
    await new Promise(resolve => setTimeout(resolve, 200));
    assert.equal(messages.at(-1).blocks[0].source, text);
  }
});
