export interface TreeNode {
  id: number;
  name: string;
  nodeType: 'file' | 'directory';
  icon?: string;
  children: TreeNode[];
}

/** Reuse Mermaid's parsed hierarchy and sanitized labels/icons. Export
 * captures the visible branches, while copying always retains the source. */
export function presentTree(svg: SVGSVGElement, root: TreeNode, fontSize: number, changed: () => void) {
  const tree = svg.querySelector<SVGGElement>('.tree-view');
  if (!tree) return;
  const groups = Array.from(tree.querySelectorAll<SVGTextElement>('.treeView-node-label')).map(label => label.parentElement!);
  const ns = 'http://www.w3.org/2000/svg';
  const make = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) => {
    const element = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, String(value));
    return element;
  };
  const scale = fontSize / 14, padding = 16 * scale, indent = 28 * scale;
  interface Row {
    node: TreeNode; group: Element; depth: number; width: number; height: number;
    x: number; y: number; children: Row[]; collapsed: boolean; control?: SVGGElement;
  }
  let index = 1; // Omit Mermaid's synthetic '/' root, which is not a source row.
  const rows: Row[] = [];
  const build = (node: TreeNode, depth: number): Row => {
    const group = groups[index++];
    const label = group.querySelector<SVGTextElement>('.treeView-node-label')!;
    const description = group.querySelector<SVGTextElement>('.treeView-node-description');
    const icon = group.querySelector('.treeView-node-icon');
    const hasIcon = node.icon !== 'none';
    const labelX = (hasIcon ? 46 : 22) * scale;
    const width = labelX + Math.max(label.getBBox().width, description?.getBBox().width ?? 0);
    const height = (description ? 50 : 32) * scale;
    const row: Row = { node, group, depth, width, height, x: padding + depth * indent, y: 0, children: [], collapsed: false };
    rows.push(row); group.classList.add('tree-row');
    const highlight = group.querySelector<SVGRectElement>('.treeView-highlight-bg');
    if (highlight) {
      highlight.setAttribute('x', String(18 * scale)); highlight.setAttribute('y', String(-height / 2 + 2));
      highlight.setAttribute('width', String(width)); highlight.setAttribute('height', String(height - 4));
    }
    label.setAttribute('x', String(labelX)); label.setAttribute('y', String(description ? -9 * scale : 0));
    if (node.children.length) label.classList.add('treeView-node-dir');
    if (description) { description.setAttribute('x', String(labelX)); description.setAttribute('y', String(12 * scale)); }
    if (icon) icon.setAttribute('transform', `translate(${22 * scale},-7)`);
    else if (hasIcon) {
      const folder = node.children.length > 0 || node.nodeType === 'directory';
      const symbol = make('g', { class: 'tree-row-icon', transform: `translate(${22 * scale},${-9 * scale}) scale(${scale})` });
      symbol.append(make('path', { d: folder ? 'M1 5V3h6l2 3h10v11H1Z' : 'M4 1h8l5 5v13H4ZM12 1v5h5M7 10h7M7 14h7', fill: 'none', stroke: 'var(--diagram-text)', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }));
      group.append(symbol);
    }
    if (node.children.length) {
      const control = make('g', { class: 'tree-toggle', role: 'button', tabindex: 0 });
      control.append(make('rect', { x: -12 * scale, y: -12 * scale, width: 24 * scale, height: 24 * scale, fill: 'transparent', stroke: 'none' }));
      control.append(make('rect', { class: 'tree-toggle-box', x: -6 * scale, y: -6 * scale, width: 12 * scale, height: 12 * scale, rx: 2 * scale }));
      control.append(make('path', { class: 'tree-toggle-mark' }));
      const toggle = () => { row.collapsed = !row.collapsed; draw(); control.focus(); };
      control.addEventListener('click', event => { event.stopPropagation(); toggle(); });
      control.addEventListener('keydown', event => {
        if (['Enter', ' ', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
          event.preventDefault(); event.stopPropagation();
          if (event.key === 'ArrowLeft') row.collapsed = true;
          else if (event.key === 'ArrowRight') row.collapsed = false;
          else { toggle(); return; }
          draw(); control.focus();
        }
      });
      group.append(control); row.control = control;
    }
    row.children = node.children.map(child => build(child, depth + 1));
    return row;
  };
  const roots = root.children.map(node => build(node, 0));
  const links = make('g', { 'aria-hidden': 'true' });
  tree.replaceChildren(links, ...rows.map(row => row.group));
  const style = make('style', {});
  style.textContent = `
    .tree-connector { fill:none; stroke:var(--diagram-line); stroke-width:1.2; }
    .treeView-node-label, .treeView-node-description { font-family:Arial,sans-serif; fill:var(--diagram-text) !important; }
    .treeView-node-description { font-style:normal; }
    .treeView-node-icon { color:var(--diagram-text); }
    .tree-toggle { cursor:pointer; outline:none; }
    .tree-toggle-box { fill:var(--diagram-bg); stroke:none; }
    .tree-toggle-mark { fill:none; stroke:var(--diagram-text); stroke-width:1.5; stroke-linecap:round; stroke-linejoin:round; }
    .tree-toggle:focus-visible .tree-toggle-box { stroke:var(--diagram-text); stroke-width:2; }
  `;
  svg.append(style);
  const draw = () => {
    let top = padding, width = 0;
    links.replaceChildren();
    for (const row of rows) (row.group as SVGElement).style.display = 'none';
    const place = (row: Row) => {
      row.y = top + row.height / 2; top += row.height;
      width = Math.max(width, row.x + row.width + padding);
      (row.group as SVGElement).style.display = '';
      row.group.setAttribute('transform', `translate(${row.x},${row.y})`);
      if (row.control) {
        row.control.setAttribute('aria-expanded', String(!row.collapsed));
        row.control.setAttribute('aria-label', `${row.collapsed ? 'Expand' : 'Collapse'} ${row.node.name}`);
        row.control.querySelector('path')!.setAttribute('d', row.collapsed
          ? `M${-2 * scale},${-4 * scale}L${2 * scale},0L${-2 * scale},${4 * scale}`
          : `M${-4 * scale},${-2 * scale}L0,${2 * scale}L${4 * scale},${-2 * scale}`);
      }
      if (row.collapsed) return;
      for (const child of row.children) {
        place(child);
        const end = child.x + (child.control ? -7 : 16) * scale;
        links.append(make('path', { class: 'tree-connector', d: `M${row.x},${row.y + 7 * scale}V${child.y}H${end}` }));
      }
    };
    roots.forEach(place);
    svg.setAttribute('viewBox', `0 0 ${Math.max(width, 160 * scale)} ${top + padding}`);
    svg.style.maxWidth = `${Math.max(width, 160 * scale)}px`;
    changed();
  };
  draw();
  return {
    expandAll: () => { rows.forEach(row => { row.collapsed = false; }); draw(); },
    collapseAll: () => { rows.forEach(row => { if (row.children.length) row.collapsed = true; }); draw(); }
  };
}
