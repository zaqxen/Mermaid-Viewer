// Wrap rendered words before measuring the gap in the edge. Keep Mermaid's
// original spans so formatting, text search and exported SVG text stay intact.
function wrapVerticalLabel(svg: SVGSVGElement, path: SVGPathElement, text: SVGTextElement) {
  const edge = path.getBoundingClientRect();
  const bounds = text.getBoundingClientRect();
  const matrix = text.getScreenCTM();
  if (!matrix || !bounds.width || edge.height <= edge.width) return;
  const em = parseFloat(getComputedStyle(text).fontSize) * Math.abs(matrix.a);
  const center = bounds.left + bounds.width / 2;
  let limit = 12 * em;
  const nodes = Array.from(svg.querySelectorAll('g.node'), node => node.getBoundingClientRect());
  for (const node of nodes) {
    if (node.bottom < bounds.top - em || node.top > bounds.bottom + em) continue;
    const clearance = Math.max(node.left - center, center - node.right);
    if (clearance > 0) limit = Math.min(limit, 2 * (clearance - em));
  }
  if (bounds.width <= limit || limit <= 0) return;
  const breaks: SVGTSpanElement[] = [];
  for (const row of text.querySelectorAll('.text-outer-tspan')) {
    let width = 0;
    for (const word of row.querySelectorAll<SVGTSpanElement>('.text-inner-tspan')) {
      const size = word.getBoundingClientRect().width;
      if (width && width + size > limit && /^\s/.test(word.textContent ?? '')) {
        breaks.push(word);
        width = 0;
      }
      width += size;
    }
  }
  if (!breaks.length) return;
  for (const word of breaks) {
    word.setAttribute('x', '0');
    word.setAttribute('dy', '1.15em');
  }
  const wrapped = text.getBoundingClientRect();
  const shift = (bounds.height - wrapped.height) / 2;
  const top = wrapped.top + shift, bottom = wrapped.bottom + shift;
  if (top < edge.top + em || bottom > edge.bottom - em ||
      nodes.some(node => node.left < wrapped.right && node.right > wrapped.left && node.top < bottom && node.bottom > top)) {
    for (const word of breaks) {
      word.removeAttribute('x');
      word.removeAttribute('dy');
    }
    return;
  }
  text.setAttribute('transform', `translate(0,${shift / matrix.d})`);
}

// Measure the final text (including line wraps and CSS translations) in its
// parent's coordinates so the pill follows the label through zoom and export.
function addLabelPill(text: SVGTextElement) {
  if (!text.textContent?.trim() || !(text.parentNode instanceof SVGGraphicsElement)) return;
  const box = text.getBBox();
  const parent = text.parentNode.getCTM(), matrix = text.getCTM();
  if (!parent || !matrix || !box.width || !box.height) return;
  const em = parseFloat(getComputedStyle(text).fontSize);
  const pill = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  pill.classList.add('connector-pill');
  pill.setAttribute('aria-hidden', 'true');
  pill.setAttribute('pointer-events', 'none');
  pill.setAttribute('x', String(box.x - em * .55));
  pill.setAttribute('y', String(box.y - em * .16));
  pill.setAttribute('width', String(box.width + em * 1.1));
  pill.setAttribute('height', String(box.height + em * .32));
  pill.setAttribute('rx', String(box.height / 2 + em * .16));
  pill.transform.baseVal.initialize(text.ownerSVGElement!.createSVGTransformFromMatrix(parent.inverse().multiply(matrix)));
  pill.style.setProperty('opacity', '1', 'important');
  pill.style.setProperty('fill-opacity', '1', 'important');
  pill.style.setProperty('fill', 'var(--diagram-pill-fill)', 'important');
  pill.style.setProperty('stroke', 'var(--diagram-node-border)', 'important');
  pill.style.setProperty('stroke-width', '.85px', 'important');
  text.before(pill);
}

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
        text.classList.add('connector-label');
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
  // Match labels to their own edge, including parallel and return routes.
  const paths = Array.from(svg.querySelectorAll<SVGPathElement>('path[data-edge]'));
  const byId = new Map(paths.map(path => [path.dataset.id, path]));
  let clipIndex = 0;
  for (const label of svg.querySelectorAll<SVGGElement>('.edgeLabel')) {
    const id = label.querySelector('[data-id]')?.getAttribute('data-id');
    if (!id) continue;
    const path = byId.get(id) ?? paths.find(edge => edge.dataset.id?.endsWith(id));
    const text = label.querySelector<SVGTextElement>('text');
    if (!path || !text || !text.textContent?.trim()) continue;
    const answer = text.textContent.trim().toLowerCase();
    if (answer === 'yes' || answer === 'no') path.dataset.answer = answer;
    if (svg.dataset.presentation === 'flowchart') wrapVerticalLabel(svg, path, text);
    const bounds = text.getBoundingClientRect(), matrix = path.getScreenCTM();
    if (!matrix) continue;
    if (svg.dataset.presentation === 'flowchart') {
      // Clip only the paint under the text,
      // preserving the complete path for arrowheads, dashes and route tracing.
      const inverse = matrix.inverse();
      const start = new DOMPoint(bounds.left, bounds.top).matrixTransform(inverse);
      const end = new DOMPoint(bounds.right, bounds.bottom).matrixTransform(inverse);
      // Mermaid sometimes places self-loop labels above the return segment.
      const center = new DOMPoint((start.x + end.x) / 2, (start.y + end.y) / 2);
      const length = path.getTotalLength();
      const samples = Math.min(160, Math.ceil(length / 2));
      let best = Infinity, dx = 0, dy = 0;
      for (let i = 1; i < samples; i++) {
        const point = path.getPointAtLength(length * i / samples);
        const distance = Math.hypot(point.x - center.x, point.y - center.y);
        if (distance < best) {
          best = distance; dx = point.x - center.x; dy = point.y - center.y;
        }
        if (best < 2) break;
      }
      if (best > 2 && Number.isFinite(best)) {
        const local = label.getScreenCTM()?.inverse().multiply(matrix);
        if (local) {
          const shift = new DOMPoint(dx, dy, 0, 0).matrixTransform(local);
          label.setAttribute('transform', `${label.getAttribute('transform') ?? ''} translate(${shift.x},${shift.y})`);
          start.x += dx; start.y += dy; end.x += dx; end.y += dy;
        }
      }
      const gap = Math.min(Math.abs(end.y - start.y), parseFloat(getComputedStyle(text).fontSize) * 1.2) * .25;
      const box = path.getBBox();
      const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;
      const outer = rect(box.x - 24, box.y - 24, box.width + 48, box.height + 48);
      const inner = rect(start.x - gap, start.y - gap, end.x - start.x + 2 * gap, end.y - start.y + 2 * gap);
      const clip = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
      clip.id = `${svg.id}-label-${clipIndex++}`;
      const cutout = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      cutout.setAttribute('clip-rule', 'evenodd');
      cutout.setAttribute('d', outer + inner);
      clip.append(cutout);
      const defs = svg.querySelector('defs') ?? svg.insertBefore(document.createElementNS('http://www.w3.org/2000/svg', 'defs'), svg.firstChild);
      defs.append(clip);
      path.setAttribute('clip-path', `url(#${clip.id})`);
      continue;
    }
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
  for (const text of svg.querySelectorAll<SVGTextElement>('.edgeLabel text, text.connector-label, text.relationshipLabel, text.messageText')) {
    addLabelPill(text);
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

// Stagger narrow parallel strokes across a solid core. Their phase follows
// distance along the path, so the diagonal bands turn with the connector.
function stripeTracks(edge: SVGGeometryElement) {
  const length = edge.getTotalLength();
  if (!length || !Number.isFinite(length)) return;
  const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  group.classList.add('flow-stripes');
  group.setAttribute('aria-hidden', 'true');
  for (const name of ['clip-path', 'transform']) {
    const value = edge.getAttribute(name);
    if (value) group.setAttribute(name, value);
  }
  const count = Math.min(1024, Math.ceil(length / 3));
  const points = Array.from({length: count + 1}, (_, i) => edge.getPointAtLength(length * i / count));
  const width = Number(edge.dataset.poleWidth);
  for (let offset = (1 - width) / 2; offset < width / 2; offset++) {
    const band = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    band.setAttribute('points', points.map((p, i) => {
      const a = points[i - 1] ?? p, b = points[i + 1] ?? p;
      const scale = offset / (Math.hypot(b.x - a.x, b.y - a.y) || 1);
      return (p.x - (b.y - a.y) * scale).toFixed(2) + ',' + (p.y + (b.x - a.x) * scale).toFixed(2);
    }).join(' '));
    band.setAttribute('pathLength', String(length));
    band.style.setProperty('--phase', offset + 'px');
    group.append(band);
  }
  edge.after(group);
  return group;
}

export function refreshMotion(svg: SVGSVGElement) {
  for (const edge of svg.querySelectorAll<SVGGeometryElement>('[data-flow-direction]')) {
    // Mermaid owns explicitly animated edges, even when our switch is on.
    if (edge.matches('.edge-animation-fast, .edge-animation-slow') ||
        !edge.dataset.motion && getComputedStyle(edge).animationName !== 'none') continue;
    if (!edge.dataset.motion) {
      const dash = getComputedStyle(edge).strokeDasharray;
      if (dash !== 'none') {
        const parts = dash.split(',').map(value => parseFloat(value));
        const period = parts.reduce((sum, value) => sum + value, 0) * (parts.length % 2 ? 2 : 1);
        if (period) {
          edge.style.setProperty('--period', period + 'px');
          edge.dataset.motion = 'dots';
          continue;
        }
      }
      const width = getComputedStyle(edge).strokeWidth;
      edge.style.setProperty('stroke-width', 'var(--pole-width, ' + width + ')', 'important');
      edge.dataset.poleWidth = parseFloat(width) >= 3 ? '4' : '2';
      edge.dataset.motion = 'pole';
    }
    if (edge.dataset.motion !== 'pole' || !document.documentElement.hasAttribute('data-animate-diagrams')) continue;
    const group = edge.nextElementSibling?.matches('.flow-stripes') ? edge.nextElementSibling : stripeTracks(edge);
    if (group) group.setAttribute('style', '--stripe-color:' + getComputedStyle(edge).stroke);
  }
}

// Only the live shadow root receives this stylesheet.
export const connectorMotion = `
.flow-stripes { display:none; pointer-events:none; }
@media screen {
  @keyframes merkdown-flow {
    from { stroke-dashoffset:var(--phase, 0px); }
    to { stroke-dashoffset:calc(var(--phase, 0px) - var(--period, 12px)); }
  }
  :host-context([data-animate-diagrams]) [data-pole-width="2"] { --pole-width:2px; }
  :host-context([data-animate-diagrams]) [data-pole-width="4"] { --pole-width:4px; }
  :host-context([data-animate-diagrams]) .flow-stripes { display:inline; }
  .flow-stripes polyline {
    fill:none !important; stroke-width:1.2px !important; stroke-dasharray:6px 6px !important;
    stroke:color-mix(in srgb, var(--stripe-color) 40%, var(--stripe-highlight, white)) !important;
    marker:none !important;
  }
  :host-context([data-diagram-color="black"]) .flow-stripes polyline { stroke:black !important; }
  :host-context([data-animate-diagrams]) :is([data-motion="dots"], .flow-stripes polyline) {
    animation:merkdown-flow .45s linear infinite;
    animation-direction:var(--flow-direction, normal);
  }
  [data-flow-direction="reverse"], [data-flow-direction="reverse"] + .flow-stripes { --flow-direction:reverse; }
  [data-flow-direction="both"], [data-flow-direction="both"] + .flow-stripes { --flow-direction:alternate; }
}
`;
