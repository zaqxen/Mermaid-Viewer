import MarkdownIt from 'markdown-it';
import { createHash } from 'node:crypto';

export type Diagram = { id: string; kind: 'diagram'; source: string; renderSource: string };
export type Block = { id: string; kind: 'prose'; html: string; diagrams?: Diagram[]; links?: string[]; externalLinks?: string[] } | Diagram;
const md = new MarkdownIt({ html: false, linkify: false, typographer: false });
const standardImages = new MarkdownIt({ html: false });
// Interpret only bare breaks in table text. Escapes and code spans still
// have their own tokens here, before Markdown-it joins escaped text.
md.core.ruler.before('text_join', 'table_breaks', state => {
  let inTable = false;
  for (const token of state.tokens) {
    if (token.type === 'table_open') inTable = true;
    if (token.type === 'table_close') inTable = false;
    if (!inTable || token.type !== 'inline' || !token.children || !/<br\s*\/?>/i.test(token.content)) continue;
    token.children = token.children.flatMap(child => {
      if (child.type !== 'text') return [child];
      const parts = child.content.split(/<br\s*\/?>/i);
      if (parts.length === 1) return [child];
      return parts.flatMap((part, index) => {
        const text = new state.Token('text', '', 0);
        text.content = part;
        return index ? [new state.Token('hardbreak', 'br', 0), text] : [text];
      });
    });
  }
});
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

// Repair only recognizable pipe tables in the rendering copy. Code blocks and
// Mermaid source stay byte-for-byte intact, including their blank lines.
function repairTableGaps(text: string): string {
  const lines = text.match(/[^\r\n]*(?:\r\n|\n|\r|$)/g) ?? [];
  const protectedLines = new Set<number>();
  for (const token of standardImages.parse(text, {})) {
    if ((token.type === 'fence' || token.type === 'code_block') && token.map) {
      for (let i = token.map[0]; i < token.map[1]; i++) protectedLines.add(i);
    }
  }
  const blank = (i: number) => i < lines.length && /^\s*$/.test(lines[i]);
  const next = (i: number) => { while (blank(i)) i++; return i; };
  const cells = (i: number) => {
    const row = (lines[i] ?? '').trim();
    if (protectedLines.has(i) || !row.includes('|') || /^ {4}|^\t/.test(lines[i] ?? '')) return [];
    const parts = row.split(/(?<!\\)(?:\\\\)*\|/);
    if (row.startsWith('|')) parts.shift();
    if (row.endsWith('|') && !row.endsWith('\\|')) parts.pop();
    return parts;
  };
  const separator = (i: number, width: number) => {
    const parts = cells(i);
    return parts.length === width && parts.every(cell => /^\s*:?-+:?\s*$/.test(cell));
  };
  // Join only a confirmed table row with explicit break continuations.
  // Wait for the full column count before consuming any following lines.
  const repairRow = (row: number, width: number) => {
    const count = cells(row).length;
    if (!count || count > width || !lines[row].trimStart().startsWith('|')) return;
    let last = row;
    const fragments = [lines[row].trimEnd()];
    for (;;) {
      const after = next(last + 1);
      if (after >= lines.length || protectedLines.has(after)) break;
      const part = lines[after].trim();
      const previous = fragments[fragments.length - 1];
      if (part === '|' && previous.endsWith('|') && !previous.endsWith('\\|')) {
        fragments.push('|');
        last = after;
        break;
      }
      if (part.startsWith('|') || previous.endsWith('|')) break;
      const endsBreak = /<br\s*\/?>$/i.test(previous);
      const startsBreak = /^<br\s*\/?>/i.test(part);
      if (!endsBreak && (!startsBreak || count === width)) break;
      if (!startsBreak && after !== last + 1) break;
      fragments.push(part);
      last = after;
      if (!/<br\s*\/?>$/i.test(part)) break;
    }
    if (last === row) return;
    const original = lines[row];
    lines[row] = fragments.join('') + (lines[last].match(/[\r\n]+$/)?.[0] ?? '');
    if (cells(row).length !== width) { lines[row] = original; return; }
    for (let j = row + 1; j <= last; j++) lines[j] = '';
  };
  const removed = new Set<number>();
  for (let i = 0; i < lines.length; i++) {
    const width = cells(i).length;
    const divider = next(i + 1);
    if (width < 2 || !separator(divider, width)) continue;
    // Let Markdown-it confirm the header/delimiter syntax before correcting it.
    if (standardImages.parse(lines[i].trimEnd() + '\n' + lines[divider], {})[0]?.type !== 'table_open') continue;
    for (let gap = i + 1; gap < divider; gap++) removed.add(gap);
    let end = divider;
    for (;;) {
      const row = next(end + 1);
      repairRow(row, width);
      if (cells(row).length !== width || separator(row, width) || separator(next(row + 1), width)) break;
      for (let gap = end + 1; gap < row; gap++) removed.add(gap);
      end = row;
    }
    i = end;
  }
  return lines.filter((_, i) => !removed.has(i)).join('');
}

export function parseDocument(text: string, resolveImage?: (source: string) => string | undefined, mermaidFile = false): Block[] {
  if (mermaidFile) {
    return [{ id: createHash("sha256").update("mermaid:" + text).digest("hex"), kind: "diagram", source: text, renderSource: text }];
  }
  text = repairTableGaps(text);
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
