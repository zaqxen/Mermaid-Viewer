type Shape = SVGGElement;
type Step = { path: SVGGeometryElement; reverse: boolean };
type Routes = Map<Shape, Map<Shape, Step>>;
const graphs = new WeakMap<SVGSVGElement, Routes>();
let active: { svg: SVGSVGElement; node: Shape; frame?: number; dot?: SVGCircleElement } | undefined;

// Resolve endpoints lazily, after layout. Screen coordinates include nested SVG
// transforms and the preview's own pan and zoom. Cache only the topology.
function routes(svg: SVGSVGElement): Routes {
  const cached = graphs.get(svg);
  if (cached) return cached;
  const graph: Routes = new Map();
  const boxes = Array.from(svg.querySelectorAll<Shape>('g.node'), node =>
    ({ node, box: node.getBoundingClientRect() })).filter(({box}) => box.width && box.height);
  function endpoint(point: DOMPoint, matrix: DOMMatrix) {
    const { x, y } = point.matrixTransform(matrix);
    let best = 18 * Math.hypot(matrix.a, matrix.b);
    let match: Shape | undefined;
    for (const {node, box} of boxes) {
      const distance = Math.hypot(Math.max(box.left - x, 0, x - box.right),
        Math.max(box.top - y, 0, y - box.bottom));
      if (distance < best) { best = distance; match = node; }
    }
    return match;
  }
  for (const path of svg.querySelectorAll<SVGGeometryElement>('[data-flow-direction]')) {
    const matrix = path.getScreenCTM();
    const length = path.getTotalLength();
    if (!matrix || !length) continue;
    const from = endpoint(path.getPointAtLength(0), matrix);
    const to = endpoint(path.getPointAtLength(length), matrix);
    if (!from || !to) continue;
    if (!graph.has(from)) graph.set(from, new Map());
    if (!graph.has(to)) graph.set(to, new Map());
    if (path.dataset.flowDirection !== 'reverse') graph.get(from)!.set(to, {path, reverse:false});
    if (path.dataset.flowDirection !== 'forward') graph.get(to)!.set(from, {path, reverse:true});
  }
  graphs.set(svg, graph);
  return graph;
}

export function clearRoute() {
  if (!active) return;
  if (active.frame !== undefined) cancelAnimationFrame(active.frame);
  active.dot?.remove();
  for (const node of active.svg.querySelectorAll('[data-route]')) node.removeAttribute('data-route');
  active = undefined;
}

function highlight(svg: SVGSVGElement, node: Shape, graph: Routes) {
  active = {svg, node};
  const options = graph.get(node)!;
  if (options.size > 1) {
    for (const option of options.keys()) option.dataset.route = 'choice';
  }
  node.dataset.route = 'current';
}

export function followRoute(node?: Shape) {
  const svg = node?.ownerSVGElement;
  if (!node || !svg) return clearRoute();
  const graph = routes(svg);
  // A directly connected destination completes the pending choice. Any other
  // shape starts a fresh interaction, including during an unfinished hop.
  const selected = active && !active.dot && active.svg === svg ? active.node : undefined;
  const next = selected && graph.get(selected)?.get(node);
  clearRoute();
  if (!graph.has(node)) return;
  const source = next && selected ? selected : node;
  const outgoing = graph.get(source)!;
  const target = next ? node : outgoing.size === 1 ? outgoing.keys().next().value : undefined;
  const step = target && outgoing.get(target);
  if (!target || !step) {
    if (outgoing.size) highlight(svg, node, graph);
    return;
  }
  const {path, reverse} = step;
  const matrix = path.getScreenCTM();
  const root = svg.getScreenCTM();
  if (!matrix || !root) return;
  const transform = root.inverse().multiply(matrix);
  const length = path.getTotalLength();
  const duration = Math.max(550, Math.min(1800, length * 4));
  const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  dot.setAttribute('r', '5');
  dot.setAttribute('aria-hidden', 'true');
  dot.classList.add('route-pulse');
  svg.append(dot);
  active = {svg, node:source, dot};
  source.dataset.route = 'current';
  const start = performance.now();
  const tick = (now: number) => {
    if (active?.dot !== dot) return;
    if (!svg.isConnected) return clearRoute();
    const progress = Math.max(0, Math.min(1, (now - start) / duration));
    const point = path.getPointAtLength(length * (reverse ? 1-progress : progress)).matrixTransform(transform);
    dot.setAttribute('cx', String(point.x));
    dot.setAttribute('cy', String(point.y));
    if (progress < 1) active.frame = requestAnimationFrame(tick);
    else {
      clearRoute();
      highlight(svg, target, graph);
    }
  };
  tick(start);
}

export const routeStyle = (id: string) => `
@media screen {
  svg { --route-color:var(--preview-link, #358bea); }
  svg:has([data-flow-direction]) g.node { cursor:pointer; }
  svg#${CSS.escape(id)} g.node[data-route="choice"] { filter:drop-shadow(0 0 3px var(--route-color)) !important; }
  svg#${CSS.escape(id)} g.node[data-route="current"] { filter:drop-shadow(0 0 3px var(--route-color)) drop-shadow(0 0 7px var(--route-color)) !important; }
  svg .route-pulse { pointer-events:none; fill:var(--route-color) !important; stroke:var(--preview-bg) !important; stroke-width:1.5px; filter:drop-shadow(0 0 4px var(--route-color)) drop-shadow(0 0 6px var(--route-color)); }
}
`;
