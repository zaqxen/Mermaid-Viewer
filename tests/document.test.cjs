const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { parseDocument } = require('../dist/document.cjs');

test('repairs blank table gaps for LF, CRLF and whitespace without editing source', () => {
  for (const eol of ['\n', '\r\n', '\r']) {
    for (const gap of ['', ' ', '\t', ' \t ', '\u00a0']) {
      const source = ['| ID | Kind | Current location | Name | Confidence | Required check |',
        gap, '| --- | --- | --- | --- | --- | --- |', gap, gap,
        '| R001 | CSS selector | accounting/templates/jv_show.html:13 | .green-tx | Low | Review required. |',
        gap, '| R002 | CSS | other.html | .blue | High | Checked. |'].join(eol);
      const html = parseDocument(source)[0].html;
      assert.equal((html.match(/<table>/g) || []).length, 1);
      assert.equal((html.match(/<td>/g) || []).length, 12);
      assert.match(html, /<td>R001<\/td>/);
      assert.match(html, /<td>R002<\/td>/);
    }
  }
});

test('joins break-separated cells and a detached final pipe only inside tables', () => {
  for (const eol of ['\n', '\r\n', '\r']) {
    const source = ['| Time | Event | Owner |', '| --- | --- | --- |',
      '| 1 | **Games**<br>', '  ', '<BR/>Round one<br />', '\t', '<br>Round two | Team |',
      '| 2 | Closing | ', '', ' |', '', 'Outside<br>'].join(eol);
    const html = parseDocument(source)[0].html;
    assert.equal((html.match(/<tr>/g) || []).length, 3);
    assert.match(html, /<td><strong>Games<\/strong><br>\s*<br>\s*Round one<br>\s*<br>\s*Round two<\/td>\s*<td>Team<\/td>/);
    assert.match(html, /<td>Closing<\/td>\s*<td><\/td>/);
    assert.match(html, /<p>Outside&lt;br&gt;<\/p>/);
    assert.doesNotMatch(html, /<p>\|/);
  }
});

test('table breaks preserve literal examples and never enable arbitrary HTML', () => {
  const html = parseDocument('| A | B |\n|---|---|\n| `<br>` | \\<br> |\n| x<br/>y | <br onclick="bad()"> |')[0].html;
  assert.match(html, /<code>&lt;br&gt;<\/code>/);
  assert.match(html, /<td>&lt;br&gt;<\/td>/);
  assert.match(html, /x<br>\s*y/);
  assert.match(html, /&lt;br onclick=/);
  assert.doesNotMatch(html, /<br onclick/);
});

test('table repair preserves code, Mermaid bytes, prose boundaries and separate tables', () => {
  const table = '| A | B |\n| --- | --- |\n\n| one | two |';
  const html = parseDocument('```text\n' + table + '\n```\n\n    | A | B |\n    | --- | --- |\n\n    | one | two |')[0].html;
  assert.doesNotMatch(html, /<table>/);
  assert.match(html, /\n\n\| one/);
  const body = 'flowchart LR\r\n A-->B\r\n\r\n';
  const parsed = parseDocument(table + '\n\n```mermaid\r\n' + body + '```\r\n');
  assert.equal(parsed.find(b => b.kind === 'diagram').source, body);
  const separate = parseDocument(table + '\n\n' + table)[0].html;
  assert.equal((separate.match(/<table>/g) || []).length, 2);
  assert.match(parseDocument(table + '\n\nA paragraph\n\n| unrelated | row |')[0].html, /<p>A paragraph<\/p>/);
  assert.doesNotMatch(parseDocument('| A | B |\n\n| nope | nope |\n\n| one | two |')[0].html, /<table>/);
  const escaped = parseDocument('| A | B |\n| --- | --- |\n \t\n| escaped \\| pipe | value |')[0].html;
  assert.match(escaped, /<td>escaped \| pipe<\/td>/);
});

test('relative file links support normal and escaped syntax while code stays literal', () => {
  for (const source of ['[sample Markdown](samples/details.md)', String.raw`[sample Markdown]\(samples/details.md)`]) {
    const block = parseDocument(source)[0];
    assert.deepEqual(block.links, ['samples/details.md']);
    assert.match(block.html, /role="link".*data-file-link="samples\/details.md"/);
    assert.equal(parseDocument('`' + source + '`')[0].links, undefined);
  }
  assert.equal(parseDocument('[unsafe](command:workbench.action.closeWindow)')[0].links, undefined);
});

test('escaped image syntax supports alt text and leaves code untouched', () => {
  const source = String.raw`![Vertical diagram]\(assets/details/vertical-colors.gif)`;
  const resolve = src => 'https://local.test/' + src;
  const html = parseDocument(source, resolve)[0].html;
  assert.match(html, /data-image-src="https:\/\/local.test\/assets\/details\/vertical-colors.gif"/);
  assert.match(html, /data-image-alt="Vertical diagram"/);
  assert.match(parseDocument(source.replace('.gif)', '.gif\\)'), resolve)[0].html, /data-image-src=/);
  assert.doesNotMatch(parseDocument(String.raw`![x]\(javascript:alert)`, resolve)[0].html, /data-image-src=/);
  assert.doesNotMatch(parseDocument('`' + source + '`', resolve)[0].html, /data-image-src=/);
  assert.doesNotMatch(parseDocument('```text\n' + source + '\n```', resolve)[0].html, /data-image-src=/);
});

test('sample retains ordered prose and all three diagrams', () => {
  const blocks = parseDocument(fs.readFileSync('tests/fixtures/mixed-diagrams.md', 'utf8'));
  assert.equal(blocks.filter(b => b.kind === 'diagram').length, 3);
  assert.deepEqual(blocks.map(b => b.kind), ['prose', 'diagram', 'prose', 'diagram', 'prose', 'diagram', 'prose']);
  assert.match(blocks.at(-1).html, /final paragraph/);
});
test('copy payload preserves CRLF, whitespace and final newline', () => {
  const body = 'flowchart LR\r\n  A --> B  \r\n';
  assert.equal(parseDocument('```mermaid\r\n' + body + '```\r\n')[0].source, body);
});
test('parser recognizes tilde/long fences and ignores non-fences', () => {
  assert.equal(parseDocument('~~~mermaid\nflowchart LR\n A-->B\n~~~')[0].kind, 'diagram');
  assert.equal(parseDocument('````mermaid\nflowchart LR\n A-->B\n````')[0].source, 'flowchart LR\n A-->B\n');
  assert.equal(parseDocument('Inline `mermaid`\n\n```js\nmermaid\n```').some(b => b.kind === 'diagram'), false);
  assert.equal(parseDocument('```mermaid\nflowchart LR\n A-->B')[0].source, 'flowchart LR\n A-->B');
});
test('stable IDs survive prose edits and inserting a different diagram', () => {
  const diagram = '```mermaid\nflowchart LR\n A-->B\n```';
  const id = parseDocument(diagram)[0].id;
  assert.equal(parseDocument('New prose\n\n' + diagram).find(b => b.kind === 'diagram').id, id);
  assert.equal(parseDocument('```mermaid\nflowchart TD\n X-->Y\n```\n' + diagram).at(-1).id, id);
});
test('raw HTML is escaped and Markdown resources cannot load or navigate', () => {
  const html = parseDocument('<script>alert(1)</script>\n\n![alt](https://example.com/x.png) [link](https://example.com)')[0].html;
  assert.doesNotMatch(html, /<script|<img|href=/);
  assert.match(html, /&lt;script&gt;/);
});
test('nested fences retain balanced list and quote structure', () => {
  const parsed = parseDocument('> Before\n>\n> ```mermaid\n> flowchart LR\n> A-->B\n> ```\n>\n> After\n\n- Item\n\n  ```mermaid\n  flowchart TD\n  X-->Y\n  ```\n');
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].diagrams.length, 2);
  assert.match(parsed[0].html, /<blockquote>[\s\S]*data-diagram-slot[\s\S]*After[\s\S]*<\/blockquote>/);
  assert.match(parsed[0].html, /<li>[\s\S]*data-diagram-slot[\s\S]*<\/li>/);
  assert.equal(parsed[0].diagrams[0].source, 'flowchart LR\nA-->B\n');
});

test('images remain inert and only relative paths use the local resolver', () => {
  const seen = [];
  const html = parseDocument('![GIF](assets/demo.gif) ![remote](https://example.com/demo.gif) ![blocked](file:///secret.png)', source => { seen.push(source); return 'https://local.test/' + source; })[0].html;
  assert.deepEqual(seen, ['assets/demo.gif']);
  assert.match(html, /data-image-remote="false"/);
  assert.match(html, /data-image-remote="true"/);
  assert.doesNotMatch(html, /<img|<script|data-image-src="file:/);
});

test('raw Mermaid files preserve exact source without Markdown fences', () => {
  const source = '%% comment\r\nflowchart TD\r\n  A --> B  \r\n';
  const block = parseDocument(source, undefined, true)[0];
  assert.equal(block.kind, 'diagram');
  assert.equal(block.source, source);
  assert.equal(block.renderSource, source);
  assert.equal(parseDocument(source, undefined, true)[0].id, block.id);
});

test('normal and escaped HTTPS links become external actions, with code and unsafe schemes inert', () => {
  const url = 'https://marketplace.visualstudio.com/items?itemName=zaqxen.mermaid-block-preview';
  for (const source of ['[official VS Code Marketplace](' + url + ')', String.raw`[official VS Code Marketplace]\(https\://marketplace.visualstudio.com/items?itemName=zaqxen.mermaid-block-preview).`]) {
    const block = parseDocument(source)[0];
    assert.deepEqual(block.externalLinks, [url]);
    assert.match(block.html, /role="link".*data-external-link="https:/);
    assert.equal(block.links, undefined);
    assert.equal(parseDocument('`' + source + '`')[0].externalLinks, undefined);
  }
  for (const url of ['command:workbench.action.closeWindow', 'javascript:alert(1)', 'file:///C:/private.txt']) {
    assert.equal(parseDocument('[unsafe](' + url + ')')[0].externalLinks, undefined);
  }
});

test("task markers support standalone and bullet syntax, with partial markers left literal", () => {
  const blocks = parseDocument("[ ] **Checkbox**\n\n- [ ] Bullet + Checkbox\n\n[x]Checked\n\n[X]Checked Also\n\n[-]Checked partial\n\n`[x]code`\n\n\\[x]escaped\n\n```text\n[x] fenced\n```");
  const html = blocks.map(b => b.html || "").join("");
  assert.equal((html.match(/role="checkbox"/g) || []).length, 4);
  assert.equal((html.match(/aria-checked="true"/g) || []).length, 2);
  assert.doesNotMatch(html, /aria-checked="mixed"/);
  assert.match(html, /\[-\]Checked partial/);
  assert.match(html, />☐<\/span>/);
  assert.match(html, />☑<\/span>/);
  assert.match(html, /<strong>Checkbox<\/strong>/);
  assert.match(html, /<code>\[x\]code<\/code>/);
});
