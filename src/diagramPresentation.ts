/** Shared SVG finishing. Preserve semantic markers (diamonds, circles, etc.)
 * and only straighten routes that are already collinear in Mermaid's layout.
 */
export function polishDiagram(svg: SVGSVGElement) {
  for (const marker of svg.querySelectorAll<SVGMarkerElement>('marker')) {
    const ordinaryC4 = svg.getAttribute('aria-roledescription') === 'c4' && /-(?:arrowhead|arrowend)$/.test(marker.id);
    if (!ordinaryC4 && !/(?:pointStart|pointEnd|stateDiagram-barbEnd)$/.test(marker.id)) continue;
    marker.setAttribute('viewBox', '0 0 10 10');
    const reverse = ordinaryC4 && marker.id.endsWith('-arrowend');
    marker.setAttribute('refX', reverse ? '1' : '9'); marker.setAttribute('refY', '5');
    marker.setAttribute('markerWidth', '10'); marker.setAttribute('markerHeight', '10');
    marker.setAttribute('markerUnits', 'userSpaceOnUse'); marker.setAttribute('orient', 'auto-start-reverse');
    marker.setAttribute('data-standard-arrow', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', reverse ? 'M9,1 L1,5 L9,9' : 'M1,1 L9,5 L1,9');
    marker.replaceChildren(path);
  }
  for (const path of svg.querySelectorAll<SVGPathElement>('path[data-edge="true"][data-points]')) {
    try {
      const points = JSON.parse(atob(path.dataset.points!)) as { x: number; y: number }[];
      if (points.length < 2 || !points.every(point => Number.isFinite(point.x) && Number.isFinite(point.y))) continue;
      const first = points[0], last = points[points.length - 1];
      const horizontal = points.every(point => Math.abs(point.y - first.y) < .01);
      const vertical = points.every(point => Math.abs(point.x - first.x) < .01);
      // Do not erase a route that doubles back, for example a self-loop.
      const distance = Math.hypot(last.x - first.x, last.y - first.y);
      const length = points.slice(1).reduce((sum, point, i) => sum + Math.hypot(point.x - points[i].x, point.y - points[i].y), 0);
      if ((horizontal || vertical) && distance > 0 && Math.abs(length - distance) < .01) {
        path.setAttribute('d', `M${first.x},${first.y}L${last.x},${last.y}`);
      }
    } catch { /* Unknown renderer metadata keeps the original route. */ }
  }
  if (svg.getAttribute('aria-roledescription') === 'c4') {
    for (const group of svg.querySelectorAll<SVGGElement>('g')) {
      const lines = Array.from(group.querySelectorAll<SVGGraphicsElement>(':scope > line, :scope > path'));
      const texts = Array.from(group.querySelectorAll<SVGTextElement>(':scope > text'));
      if (lines.length !== texts.length || group.closest('defs, marker')) continue;
      for (const [index, line] of lines.entries()) {
        const text = texts[index];
        if (line instanceof SVGPathElement) {
          const midpoint = line.getPointAtLength(line.getTotalLength() / 2);
          text.setAttribute('x', String(midpoint.x)); text.setAttribute('y', String(midpoint.y - 12));
        } else if (line instanceof SVGLineElement) {
          text.setAttribute('x', String((line.x1.baseVal.value + line.x2.baseVal.value) / 2));
          text.setAttribute('y', String((line.y1.baseVal.value + line.y2.baseVal.value) / 2 - 12));
        }
      }
    }
  }
  // Move unboxed edge text off a connector only when the line crosses it.
  for (const label of svg.querySelectorAll<SVGGElement>('.edgeLabel')) {
    const id = label.querySelector('[data-id]')?.getAttribute('data-id');
    const path = Array.from(svg.querySelectorAll<SVGPathElement>('path[data-edge]')).find(path => id && (path.dataset.id === id || path.dataset.id?.endsWith(id)));
    const text = label.querySelector<SVGTextElement>('text');
    if (!path || !text || !text.textContent?.trim()) continue;
    const bounds = text.getBoundingClientRect(), matrix = path.getScreenCTM();
    if (!matrix) continue;
    const length = path.getTotalLength();
    for (let i = 1; i < 40; i++) {
      const distance = length * i / 40, point = path.getPointAtLength(distance);
      const screen = new DOMPoint(point.x, point.y).matrixTransform(matrix);
      if (screen.x < bounds.left - 2 || screen.x > bounds.right + 2 || screen.y < bounds.top - 2 || screen.y > bounds.bottom + 2) continue;
      const next = path.getPointAtLength(Math.min(length, distance + 1));
      const size = text.getBBox();
      const vertical = Math.abs(next.y - point.y) > Math.abs(next.x - point.x);
      label.setAttribute('transform', (label.getAttribute('transform') ?? '') + ` translate(${vertical ? size.width / 2 + 12 : 0},${vertical ? 0 : -size.height - 4})`);
      break;
    }
  }
}

/** Read the final marker positions, including markers defined by Mermaid CSS.
 * Leave unmarked edges, axes, symbols and node outlines untouched. */
export function markDirections(svg: SVGSVGElement) {
  for (const edge of svg.querySelectorAll<SVGGeometryElement>('path, line, polyline')) {
    if (edge.closest('defs, marker, clipPath, mask, .axis, .node')) continue;
    const { markerStart, markerEnd } = getComputedStyle(edge);
    const start = markerStart.startsWith('url(');
    const end = markerEnd.startsWith('url(');
    if (start || end) edge.dataset.flowDirection = start ? (end ? 'both' : 'reverse') : 'forward';
  }
}

// Only the live shadow root receives this stylesheet. PNGs clone the SVG alone.
export const connectorMotion = `
@media screen {
  @keyframes merkdown-flow {
    from { stroke-dashoffset: 0; }
    to { stroke-dashoffset: -18px; }
  }
  :host-context([data-animate-diagrams]) [data-flow-direction] {
    stroke-dasharray: 10px 8px !important;
    animation: merkdown-flow .45s linear infinite;
  }
  :host-context([data-animate-diagrams]) [data-flow-direction="reverse"] {
    animation-direction: reverse;
  }
  :host-context([data-animate-diagrams]) [data-flow-direction="both"] {
    animation-name: merkdown-both;
    animation-direction: alternate;
    animation-duration: 1.8s;
  }
  @keyframes merkdown-both {
    from { stroke-dashoffset: 0; }
    to { stroke-dashoffset: -72px; }
  }
}
`;
