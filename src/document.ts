import MarkdownIt from 'markdown-it';
import { createHash } from 'node:crypto';

export type Diagram = { id: string; kind: 'diagram'; source: string; renderSource: string };
export type Block = { id: string; kind: 'prose'; html: string; diagrams?: Diagram[]; links?: string[]; externalLinks?: string[] } | Diagram;
const md = new MarkdownIt({ html: false, linkify: false, typographer: false });
const standardImages = new MarkdownIt({ html: false });
md.core.ruler.after('inline', 'task_markers', state => {
  for (const token of state.tokens) {
    if (token.type !== 'inline' || !token.children?.length) continue;
    const first = token.children[0];
    if (first.type !== 'text') continue;
    const match = /^\[([ xX])\]\s*/.exec(first.content);
    if (!match || !/^\[([ xX])\]/.test(token.content)) continue;
    first.content = first.content.slice(match[0].length);
    const marker = new state.Token('task_marker', 'span', 0);
    marker.content = match[1] === ' ' ? 'false' : 'true';
    token.children.unshift(marker);
  }
});
md.renderer.rules.task_marker = (tokens, index) => {
  const value = tokens[index].content;
  const label = value === 'true' ? 'Checked' : 'Unchecked';
  return `<span class="task-checkbox" role="checkbox" aria-checked="${value}" aria-disabled="true" aria-label="${label}">${value === 'true' ? '☑' : '☐'}</span> `;
};
// Accept pasted image syntax with an escaped opening parenthesis. Keep this
// inside inline parsing so code spans, code fences and copied source stay intact.
md.inline.ruler.before('image', 'escaped_image', (state, silent) => {
  const match = /^!\[((?:\\.|[^\]\\])*)\]\\\(([^\s]*?)(?:\\\)|\))/.exec(state.src.slice(state.pos, state.posMax));
  if (!match) return false;
  const normalized = `![${match[1]}](${match[2]})`;
  const children = standardImages.parseInline(normalized, {})[0]?.children;
  if (children?.length !== 1 || children[0].type !== 'image') return false;
  if (!silent) {
    const image = children[0];
    const token = state.push('image', 'img', 0);
    token.attrs = image.attrs; token.content = image.content; token.children = image.children;
  }
  state.pos += match[0].length;
  return true;
});
// Inert placeholders: only the preview can turn these into image requests.
md.renderer.rules.image = (tokens, i, _options, env) => {
  const token = tokens[i];
  const source = token.attrGet('src') ?? '';
  const remote = /^https?:\/\//i.test(source);
  const relative = !/^(?:[a-z][a-z0-9+.-]*:|[\\/])/i.test(source);
  const url = remote ? source : relative ? env.resolveImage?.(source) : undefined;
  const alt = md.utils.escapeHtml(token.content);
  return url ? `<span class="markdown-image" data-image-src="${md.utils.escapeHtml(url)}" data-image-remote="${remote}" data-image-alt="${alt}">${alt}</span>` : alt;
};
md.inline.ruler.before('link', 'escaped_file_link', (state, silent) => {
  const match = /^\[((?:\\.|[^\]\\])*)\]\\\(([^\s]*?)(?:\\\)|\))/.exec(state.src.slice(state.pos, state.posMax));
  if (!match) return false;
  const children = standardImages.parseInline(`[${match[1]}](${match[2]})`, {})[0]?.children;
  if (!children || children[0]?.type !== 'link_open' || children.at(-1)?.type !== 'link_close') return false;
  if (!silent) for (const child of children) {
    const token = state.push(child.type, child.tag, child.nesting);
    token.attrs = child.attrs; token.content = child.content; token.children = child.children;
  }
  state.pos += match[0].length;
  return true;
});
md.renderer.rules.link_open = (tokens, i, _options, env) => {
  const href = tokens[i].attrGet('href') ?? '';
  if (/^https?:\/\//i.test(href)) {
    env.externalLinks?.push(href);
    return `<span class="markdown-link" role="link" tabindex="0" data-external-link="${md.utils.escapeHtml(href)}">`;
  }
  if (href && !/^(?:[a-z][a-z0-9+.-]*:|[\\/#])/i.test(href)) {
    env.links?.push(href);
    return `<span class="markdown-link" role="link" tabindex="0" data-file-link="${md.utils.escapeHtml(href)}">`;
  }
  return '<span class="markdown-link">';
};
md.renderer.rules.link_close = () => '</span>';

export function parseDocument(text: string, resolveImage?: (source: string) => string | undefined, mermaidFile = false): Block[] {
  if (mermaidFile) {
    return [{ id: createHash("sha256").update("mermaid:" + text).digest("hex"), kind: "diagram", source: text, renderSource: text }];
  }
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
    const links: string[] = [];
    const externalLinks: string[] = [];
    const html = renderer.renderer.render(prose, renderer.options, { resolveImage, links, externalLinks });
    blocks.push({ id: id('prose:' + html), kind: 'prose', html, ...(nested.length ? { diagrams: nested } : {}), ...(links.length ? { links } : {}), ...(externalLinks.length ? { externalLinks } : {}) });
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
