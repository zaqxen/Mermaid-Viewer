import MarkdownIt from 'markdown-it';
import { createHash } from 'node:crypto';

export type Diagram = { id: string; kind: 'diagram'; source: string; renderSource: string };
export type Block = { id: string; kind: 'prose'; html: string; diagrams?: Diagram[] } | Diagram;
const md = new MarkdownIt({ html: false, linkify: false, typographer: false });
// Markdown never fetches resources or navigates the webview.
md.renderer.rules.image = (tokens, i) => md.utils.escapeHtml(tokens[i].content);
md.renderer.rules.link_open = () => '<span class="markdown-link">';
md.renderer.rules.link_close = () => '</span>';

export function parseDocument(text: string): Block[] {
  const tokens = md.parse(text, {});
  const lines = text.match(/[^\r\n]*(?:\r\n|\n|\r|$)/g) ?? [];
  const blocks: Block[] = [];
  const counts = new Map<string, number>();
  const id = (value: string) => {
    const hash = createHash('sha256').update(value).digest('hex');
    const count = counts.get(hash) ?? 0;
    counts.set(hash, count + 1);
    return `${hash}-${count}`;
  };
  let prose: typeof tokens = [];
  let nested: Diagram[] = [];
  // Nested fences remain inside the Markdown list/quote structure.
  const renderer = new MarkdownIt({ html: false });
  Object.assign(renderer.renderer.rules, md.renderer.rules);
  renderer.renderer.rules.fence = (items, index, options, env, self) => {
    const diagram = nested.find(d => d.id === items[index].meta?.diagramId);
    return diagram ? `<div data-diagram-slot="${diagram.id}"></div>` : md.renderer.render([items[index]], md.options, env);
  };
  const flush = () => {
    if (!prose.length) return;
    const html = renderer.renderer.render(prose, renderer.options, {});
    blocks.push({ id: id('prose:' + html), kind: 'prose', html, ...(nested.length ? { diagrams: nested } : {}) });
    prose = []; nested = [];
  };
  for (const token of tokens) {
    if (token.type !== 'fence' || token.info.trim().split(/\s+/)[0].toLowerCase() !== 'mermaid') {
      prose.push(token); continue;
    }
    const [start, end] = token.map!;
    const last = lines[end - 1] ?? '';
    const closed = new RegExp(`^[ >]*${token.markup[0]}{${token.markup.length},}\\s*$`).test(last.trimEnd());
    // At top level preserve every original byte of the fence body. Inside a
    // list/quote, the parser removes the Markdown container indentation.
    const source = token.level === 0 ? lines.slice(start + 1, closed ? end - 1 : end).join('')
      : token.content.replace(/\n/g, text.includes('\r\n') ? '\r\n' : '\n');
    const diagram: Diagram = { id: id('diagram:' + source + '\0' + token.content), kind: 'diagram', source, renderSource: token.content };
    if (token.level === 0) { flush(); blocks.push(diagram); }
    else { nested.push(diagram); token.meta = { diagramId: diagram.id }; prose.push(token); }
  }
  flush();
  return blocks;
}
