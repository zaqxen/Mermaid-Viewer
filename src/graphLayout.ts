/** Give a simple LR hub's outgoing leaf its own bottom port.
 * Work on the rendered SVG only; complex/composite graphs retain Mermaid's layout.
 */
export function arrangeGraphBranch(svg: SVGSVGElement) {
  // The compact hub reroutes every edge without reserving space for inline text.
  if (svg.dataset.presentation === 'flowchart' && svg.querySelector('.edgeLabel text')) return;
  const nodes = Array.from(svg.querySelectorAll<SVGGElement>('.nodes > .node'));
  const paths = Array.from(svg.querySelectorAll<SVGPathElement>('path[data-edge="true"]'));
  if (nodes.length < 4 || paths.length < 5 || svg.querySelector('.cluster, .mbpDecision')) return;
  const boxes = nodes.map(node => {
    const rect = node.querySelector<SVGRectElement>(':scope > rect');
    const transform = node.transform.baseVal.consolidate()?.matrix;
    if (!rect || !transform || transform.a !== 1 || transform.d !== 1 || transform.b || transform.c) return undefined;
    return { node, x: transform.e, y: transform.f, w: rect.width.baseVal.value, h: rect.height.baseVal.value };
  });
  if (boxes.some(box => !box)) return;
  const states = boxes as NonNullable<typeof boxes[number]>[];
  const endpoint = (point: { x: number; y: number }) => states.find(state => {
    const dx = Math.abs(point.x - state.x), dy = Math.abs(point.y - state.y);
    return dx <= state.w / 2 + 2 && dy <= state.h / 2 + 2
      && Math.min(Math.abs(dx - state.w / 2), Math.abs(dy - state.h / 2)) < 2;
  });
  const edges = paths.map(path => {
    try {
      const points = JSON.parse(atob(path.dataset.points ?? '')) as { x: number; y: number }[];
      return { path, from: endpoint(points[0]), to: endpoint(points[points.length - 1]) };
    } catch { return { path, from: undefined, to: undefined }; }
  });
  if (edges.some(edge => !edge.from || !edge.to || edge.from === edge.to)) return;
  for (const hub of states) {
    const outgoing = edges.filter(edge => edge.from === hub);
    const incoming = edges.filter(edge => edge.to === hub);
    if (outgoing.length !== 3 || incoming.length !== 2) continue;
    const peers = incoming.map(edge => edge.from!);
    const leaf = outgoing.find(edge => !peers.includes(edge.to!))?.to;
    if (!leaf || !peers.every(peer => outgoing.some(edge => edge.to === peer))
      || !peers.every(peer => edges.filter(edge => edge.from === peer || edge.to === peer).length === 2)
      || edges.filter(edge => edge.from === leaf || edge.to === leaf).length !== 1
      || !peers.some(peer => peer.x < hub.x) || !peers.some(peer => peer.x > hub.x)) continue;
    const branch = outgoing.find(edge => edge.to === leaf)!;
    const label = Array.from(svg.querySelectorAll<SVGGElement>('.edgeLabel')).find(group => group.querySelector('[data-id]')?.getAttribute('data-id') === branch.path.dataset.id);
    const labelWidth = label?.getBBox().width ?? 0;
    const gap = Math.max(80, (label?.getBBox().height ?? 0) + 48);
    const row = [hub, ...peers];
    const rowWidth = Math.max(...row.map(state => state.w));
    const rowHeight = Math.max(...row.map(state => state.h));
    const spacing = 36;
    const affected = [hub, ...peers, leaf];
    // An independent hub can occur inside a larger diagram. Leave it alone
    // when the proposed compact footprint would collide with another component.
    const left = hub.x - rowWidth * 1.5 - spacing, right = Math.max(hub.x + rowWidth * 1.5 + spacing, hub.x + 16 + labelWidth);
    const top = hub.y - rowHeight / 2, bottom = hub.y + rowHeight / 2 + gap + leaf.h;
    if (states.some(state => !affected.includes(state) && state.x + state.w / 2 > left - 16 && state.x - state.w / 2 < right + 16
      && state.y + state.h / 2 > top - 16 && state.y - state.h / 2 < bottom + 16)) continue;
    // Match the main row's box dimensions without stretching text, so both
    // borders and the reciprocal horizontal ports line up cleanly.
    for (const state of row) {
      const rect = state.node.querySelector<SVGRectElement>(':scope > rect')!;
      rect.setAttribute('x', String(-rowWidth / 2)); rect.setAttribute('y', String(-rowHeight / 2));
      rect.setAttribute('width', String(rowWidth)); rect.setAttribute('height', String(rowHeight));
      state.w = rowWidth; state.h = rowHeight; state.y = hub.y;
    }
    peers.forEach(peer => { peer.x = hub.x + (peer.x < hub.x ? -1 : 1) * (rowWidth + spacing); });
    leaf.x = hub.x; leaf.y = hub.y + hub.h / 2 + gap + leaf.h / 2;
    affected.forEach(state => state.node.setAttribute('transform', `translate(${state.x},${state.y})`));
    for (const edge of edges.filter(edge => edge.from === hub || edge.to === hub)) {
      const from = edge.from!, to = edge.to!;
      let points: { x: number; y: number }[];
      if (edge === branch) points = [{ x: hub.x, y: hub.y + hub.h / 2 }, { x: leaf.x, y: leaf.y - leaf.h / 2 }];
      else {
        const right = to.x > from.x;
        const offset = (right ? -1 : 1) * Math.min(9, from.h / 4, to.h / 4);
        points = [{ x: from.x + (right ? 1 : -1) * from.w / 2, y: hub.y + offset },
          { x: to.x - (right ? 1 : -1) * to.w / 2, y: hub.y + offset }];
      }
      edge.path.setAttribute('d', `M${points[0].x},${points[0].y}L${points[1].x},${points[1].y}`);
      edge.path.dataset.points = btoa(JSON.stringify(points));
    }
    if (label) label.setAttribute('transform', `translate(${hub.x + 16 + labelWidth / 2},${hub.y + hub.h / 2 + gap / 2 + 8})`);
    // Include moved nodes and label in the exported and displayed canvas.
    const bounds = svg.getBBox();
    svg.setAttribute('viewBox', `${bounds.x - 12} ${bounds.y - 12} ${bounds.width + 24} ${bounds.height + 24}`);
    svg.style.maxWidth = 'none';
    svg.setAttribute('data-branch-layout', 'bottom');
    return;
  }
}
