export type GridBlock = {
  id: string; type?: string; label?: string; widthInColumns?: number; columns?: number; children?: GridBlock[];
};
export type GridEdge = { start?: string; end?: string; label?: string };
type Item = { block: GridBlock; node?: SVGGElement; hidden: boolean; heading: boolean; w: number; h: number; grid?: Grid };
type Grid = { widths: number[]; rows: { cells: { item: Item; col: number; span: number }[]; h: number }[]; w: number; h: number };
const ns = 'http://www.w3.org/2000/svg';

/** Compact rectangular block grids using Mermaid's parsed spans and hierarchy.
 * Other block shapes retain the native renderer's geometry and styling.
 */
export function presentBlockGrid(svg: SVGSVGElement, blocks: GridBlock[], edges: GridEdge[], columns: number, fontSize: number) {
  const flat = (items: GridBlock[]): GridBlock[] => items.flatMap(item => [item, ...flat(item.children ?? [])]);
  if (columns < 1 || columns > 100 || edges.some(edge => edge.start === edge.end)
    || flat(blocks).some(item => !['square', 'round', 'composite', 'space'].includes(item.type ?? '')
      || (item.type === 'composite' && (!(item.columns && item.columns > 0 && item.columns <= 100) || item.label)))) return;
  const nodes = new Map(Array.from(svg.querySelectorAll<SVGGElement>('g.node')).map(node => [node.id.slice(svg.id.length + 1), node]));
  if (flat(blocks).some(item => item.type !== 'space' && !nodes.get(item.id)?.querySelector(':scope > rect'))) return;
  const positions = new Map<string, { x: number; y: number; w: number; h: number; hidden: boolean; parentBottom?: number }>();
  const padding = 20, rowGap = 32, lineHeight = fontSize * 1.4;
  const invisible = (paint: string) => paint === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(paint) || paint === 'none';
  const decode = (value: string) => value.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const measure = (block: GridBlock): Item => {
    if (block.type === 'space') return { block, hidden: true, heading: false, w: 40, h: 6 };
    const node = nodes.get(block.id)!;
    const rect = node.querySelector<SVGRectElement>(':scope > rect')!;
    const text = node.querySelector<SVGTextElement>('text');
    const hiddenRect = invisible(getComputedStyle(rect).fill) && invisible(getComputedStyle(rect).stroke);
    const hidden = hiddenRect && (!text || invisible(getComputedStyle(text).fill));
    const heading = hiddenRect && !hidden;
    // Recreate explicit label lines rather than accepting native column-width wrapping.
    const label = node.querySelector<SVGGElement>(':scope > .label');
    if (label) {
      label.replaceChildren(); label.setAttribute('transform', 'translate(0,0)');
      const value = decode(block.label ?? '').replace(/<br\s*\/?\s*>/gi, '\n');
      const lines = value.split('\n');
      const newText = document.createElementNS(ns, 'text'); newText.setAttribute('text-anchor', 'middle');
      lines.forEach((line, index) => {
        const span = document.createElementNS(ns, 'tspan'); span.setAttribute('x', '0');
        span.setAttribute('y', String((index - (lines.length - 1) / 2) * lineHeight + fontSize * .35));
        span.textContent = line; newText.append(span);
      });
      label.append(newText);
    }
    for (const element of [node, ...Array.from(node.querySelectorAll<SVGElement>('*'))]) {
      for (const property of ['fill', 'stroke', 'color']) element.style.removeProperty(property);
    }
    node.dataset.blockRole = hidden ? 'hidden' : heading ? 'heading' : 'component';
    node.style.opacity = hidden ? '0' : '1';
    rect.style.setProperty('fill', hiddenRect ? 'transparent' : 'var(--diagram-node-fill)', 'important');
    rect.style.setProperty('stroke', hiddenRect ? 'transparent' : 'var(--diagram-node-border)', 'important');
    for (const text of node.querySelectorAll<SVGElement>('text, tspan')) text.style.setProperty('fill', 'var(--diagram-text)', 'important');
    const bounds = label?.getBBox();
    const grid = block.type === 'composite' ? build(block.children ?? [], block.columns ?? 1) : undefined;
    return { block, node, hidden, heading, grid,
      w: grid ? grid.w + padding * 2 : hidden ? 40 : Math.max(heading ? 100 : fontSize * 12, (bounds?.width ?? 0) + (heading ? 12 : 88)),
      h: grid ? grid.h + padding * 2 : hidden ? 32 : (bounds?.height ?? fontSize) + (heading ? 12 : 32) };
  };
  function build(children: GridBlock[], count: number): Grid {
    count = Math.max(1, Math.min(100, count));
    const rows: Grid['rows'] = []; let col = 0;
    for (const child of children) {
      const item = measure(child), span = child.type === 'space' ? 1 : Math.min(count, Math.max(1, child.widthInColumns ?? 1));
      if (!rows.length || col + span > count || col === count) { rows.push({ cells: [], h: 0 }); col = 0; }
      const row = rows[rows.length - 1]; row.cells.push({ item, col, span }); row.h = Math.max(row.h, item.h); col += span;
    }
    const widths = Array(count).fill(32) as number[];
    if (count > 1) for (const row of rows) if (row.cells.every(cell => cell.item.hidden) && row.cells.some(cell => cell.item.node)) row.h = 0;
    for (const row of rows) for (const cell of row.cells) if (cell.span === 1) widths[cell.col] = Math.max(widths[cell.col], cell.item.w);
    for (const row of rows) for (const cell of row.cells) {
      const available = widths.slice(cell.col, cell.col + cell.span).reduce((a, b) => a + b, 0);
      if (cell.item.w > available) for (let i = cell.col; i < cell.col + cell.span; i++) widths[i] += (cell.item.w - available) / cell.span;
    }
    return { rows, widths, w: widths.reduce((a, b) => a + b, 0), h: rows.reduce((sum, row) => sum + row.h, 0) + Math.max(0, rows.filter(row => row.h > 0).length - 1) * rowGap };
  }
  const root = build(blocks, columns);
  function place(grid: Grid, x: number, y: number, width: number, parentTop?: number, parentBottom?: number) {
    const active = grid.widths.map((_, col) => grid.rows.some(row => row.cells.some(cell => cell.col === col && cell.span === 1 && !cell.item.hidden)));
    const extra = (width - grid.w) / Math.max(1, active.filter(Boolean).length);
    const widths = grid.widths.map((w, col) => w + (active[col] ? extra : 0));
    let top = y;
    for (const row of grid.rows) {
      for (const cell of row.cells) {
        const { item, col, span } = cell;
        const left = x + widths.slice(0, col).reduce((a, b) => a + b, 0);
        const cellWidth = widths.slice(col, col + span).reduce((a, b) => a + b, 0);
        if (!item.node) continue;
        const w = item.grid ? cellWidth : item.heading ? cellWidth : cellWidth - 48;
        const h = item.grid ? item.h : item.hidden ? item.h : row.h;
        const cx = left + cellWidth / 2, cy = item.hidden && parentTop !== undefined ? parentTop : top + row.h / 2;
        item.node.setAttribute('transform', `translate(${cx},${cy})`);
        const rect = item.node.querySelector<SVGRectElement>(':scope > rect')!;
        rect.setAttribute('x', String(-w / 2)); rect.setAttribute('y', String(-h / 2));
        rect.setAttribute('width', String(w)); rect.setAttribute('height', String(h));
        positions.set(item.block.id, { x: cx, y: cy, w, h, hidden: item.hidden, parentBottom });
        if (item.grid) place(item.grid, left + padding, cy - h / 2 + padding, w - padding * 2, cy - h / 2, cy + h / 2);
      }
      if (row.h > 0) top += row.h + rowGap;
    }
  }
  place(root, 0, 0, root.w);
  for (const edge of edges) {
    const from = positions.get(edge.start ?? ''), to = positions.get(edge.end ?? '');
    if (!from || !to) continue;
    const path = Array.from(svg.querySelectorAll<SVGPathElement>('path[data-edge]')).find(path => path.dataset.id?.endsWith(`-${edge.start}-${edge.end}`));
    if (!path) continue;
    const dx = to.x - from.x, dy = to.y - from.y;
    const vertical = Math.abs(dy) > Math.abs(dx);
    const a = { x: from.x, y: from.y }, b = { x: to.x, y: to.y };
    if (vertical) { a.y += Math.sign(dy) * from.h / 2; b.y -= to.hidden ? 0 : Math.sign(dy) * to.h / 2; if (to.hidden) b.x = a.x; }
    else { a.x += Math.sign(dx) * from.w / 2; b.x -= to.hidden ? 0 : Math.sign(dx) * to.w / 2; }
    const points = vertical ? [a, { x: a.x, y: (a.y + b.y) / 2 }, { x: b.x, y: (a.y + b.y) / 2 }, b]
      : [a, { x: (a.x + b.x) / 2, y: a.y }, { x: (a.x + b.x) / 2, y: b.y }, b];
    path.setAttribute('d', points.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(''));
    path.dataset.points = btoa(JSON.stringify(points));
    const label = Array.from(svg.querySelectorAll<SVGGElement>('.edgeLabel')).find(group => group.querySelector('[data-id]')?.getAttribute('data-id')?.endsWith(`-${edge.start}-${edge.end}`));
    if (label) {
      const cy = vertical && to.hidden && from.parentBottom !== undefined && b.y > from.parentBottom
        ? (from.parentBottom + b.y) / 2 : (a.y + b.y) / 2;
      const cx = (a.x + b.x) / 2;
      label.setAttribute('transform', `translate(${cx},${cy})`);
      // A theme-coloured label background keeps the line out of the text.
      label.dataset.blockLabel = 'true';
    }
  }
  const bounds = svg.getBBox();
  svg.setAttribute('viewBox', `${bounds.x - 12} ${bounds.y - 12} ${bounds.width + 24} ${bounds.height + 24}`);
  svg.style.maxWidth = 'none'; svg.dataset.blockGrid = 'compact';
}
