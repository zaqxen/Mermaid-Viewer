import { refreshMotion } from './diagramPresentation';
type RGB = [number, number, number];
const originals = new WeakMap<SVGElement, Map<string, [string, string]>>();
const rgb = (value: string): RGB | undefined => {
  const match = /^rgba?\(([^)]+)\)$/.exec(value);
  if (!match) return;
  const parts = match[1].split(/[,\s/]+/).filter(Boolean).map(Number);
  if (parts.length > 3 && parts[3] === 0) return;
  return parts.slice(0, 3) as RGB;
};
const luminance = (colour: RGB) => colour.map(value => value / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
  .reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
export const contrastRatio = (a: RGB, b: RGB) => (Math.max(luminance(a), luminance(b)) + .05) / (Math.min(luminance(a), luminance(b)) + .05);
const paint = (colour: RGB) => `rgb(${colour.join(', ')})`;
const alpha = (value: string) => value.startsWith('rgba(') ? Number(value.slice(5, -1).split(',')[3]) : 1;

/** Re-evaluate actual SVG paints against their backgrounds after every theme
 * change. Restore prior repairs first so a previous theme never becomes input.
 */
export function ensureDiagramContrast(svg: SVGSVGElement) {
  const all = Array.from(svg.querySelectorAll<SVGElement>('*'));
  for (const node of all) for (const [property, [value, priority]] of originals.get(node) ?? []) {
    if (value) node.style.setProperty(property, value, priority); else node.style.removeProperty(property);
  }
  const set = (node: SVGElement, property: string, value: string) => {
    let properties = originals.get(node);
    if (!properties) { properties = new Map(); originals.set(node, properties); }
    if (!properties.has(property)) properties.set(property, [node.style.getPropertyValue(property), node.style.getPropertyPriority(property)]);
    node.style.setProperty(property, value, 'important');
  };
  const visible = (node: SVGElement) => {
    for (let parent: Element | null = node; parent && parent !== svg.parentElement; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      if (Number(style.opacity) === 0 || style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  };
  const canvasProbe = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  canvasProbe.style.fill = 'var(--diagram-bg)'; svg.append(canvasProbe);
  const canvas = rgb(getComputedStyle(canvasProbe).fill) ?? [32, 33, 35]; canvasProbe.remove();
  const light = luminance(canvas) > .5;
  const palette = document.documentElement.dataset.diagramColor;
  canvasProbe.style.fill = palette === 'white' || palette === 'gray' ? 'var(--diagram-node-border)' : 'var(--diagram-text)';
  svg.append(canvasProbe);
  const accent = rgb(getComputedStyle(canvasProbe).fill) ?? canvas;
  canvasProbe.remove();
  svg.style.setProperty('--stripe-highlight', light && palette === 'white' ? 'black' : 'white');
  const candidates: RGB[] = [[17, 24, 39], [249, 250, 251], [0, 0, 0], [255, 255, 255]];
  const choose = (backgrounds: RGB[]) => candidates.reduce((best, colour) => Math.min(...backgrounds.map(bg => contrastRatio(colour, bg))) > Math.min(...backgrounds.map(bg => contrastRatio(best, bg))) ? colour : best);
  // Suppress Mermaid's original square backgrounds behind our measured pills.
  for (const node of svg.querySelectorAll<SVGElement>('.edgeLabel rect:not(.connector-pill), .edgeLabel .labelBkg, .relationshipLabelBox')) {
    set(node, 'fill', 'transparent'); set(node, 'stroke', 'none');
  }
  const shapes = Array.from(svg.querySelectorAll<SVGGraphicsElement>('rect, circle, ellipse, polygon, path'))
    .filter(node => !node.closest('defs, marker') && (!node.closest('.edgeLabel') || node.matches('.connector-pill')) && visible(node))
    .map(node => {
      const style = getComputedStyle(node);
      return { node, bounds: node.getBoundingClientRect(), fill: rgb(style.fill), alpha: Number(style.fillOpacity) * alpha(style.fill) };
    })
    .filter(shape => shape.fill && shape.bounds.width > 0 && shape.bounds.height > 0);
  const backgrounds = (bounds: DOMRect, exclude?: Element) => {
    const x = bounds.x + bounds.width / 2, y = bounds.y + bounds.height / 2;
    return shapes.filter(shape => shape.node !== exclude && shape.bounds.left <= x && shape.bounds.right >= x && shape.bounds.top <= y && shape.bounds.bottom >= y)
      .sort((a, b) => a.bounds.width * a.bounds.height - b.bounds.width * b.bounds.height);
  };
  const blend = (fill: RGB, opacity: number, background: RGB): RGB => fill.map((channel, i) => channel * opacity + background[i] * (1 - opacity)) as RGB;
  const surface = (layers: ReturnType<typeof backgrounds>) => layers.slice().reverse().reduce((colour, layer) => blend(layer.fill!, layer.alpha, colour), canvas);
  for (const text of svg.querySelectorAll<SVGTextElement>('text')) {
    if (!visible(text) || !text.textContent?.trim()) continue;
    const background = surface(backgrounds(text.getBoundingClientRect()));
    const current = rgb(getComputedStyle(text).fill);
    if (!current) continue; // Explicitly invisible text stays invisible.
    const repaired = contrastRatio(current, background) < 4.5 ? choose([background]) : current;
    // Descendant tspan rules can otherwise override their repaired parent.
    for (const part of [text, ...Array.from(text.querySelectorAll<SVGTSpanElement>('tspan'))]) {
      const colour = rgb(getComputedStyle(part).fill);
      if (colour && contrastRatio(colour, background) < 4.5) set(part, 'fill', paint(repaired));
    }
  }
  for (const node of svg.querySelectorAll<SVGGraphicsElement>('path, line, polyline, polygon, rect, circle, ellipse')) {
    if (node.closest('.flow-stripes')) continue;
    if (!visible(node) || (node.closest('.edgeLabel') && !node.matches('.connector-pill')) || node.matches('.relationshipLabelBox')) continue;
    const style = getComputedStyle(node);
    const connector = node.matches('[data-flow-direction], .flowchart-link, .transition');
    if (connector && !node.style.stroke && !node.hasAttribute('stroke')) {
      const colour = node.dataset.answer === 'yes' ? (light ? '#137341' : '#6ee7a0')
        : node.dataset.answer === 'no' ? (light ? '#b42335' : '#ff858c') : palette === 'black' ? (light ? '#878787' : '#eee') : paint(accent);
      set(node, 'stroke', colour);
    }
    const stroke = rgb(style.stroke);
    if (!stroke || Number(style.strokeOpacity) === 0) continue;
    const fill = rgb(style.fill);
    if (node.matches('.node :is(rect, polygon, ellipse, circle, path):not(.label *), .actor, .note, .labelBox, .connector-pill')) {
      set(node, 'stroke-width', '.85px');
      set(node, 'stroke-opacity', '1');
    }
    // A series crosses both bars and open canvas. Its midpoint may land on
    // any bar, so use a theme-neutral stroke with a contrasting outline.
    if (node.matches('[class*="line-plot-"] path')) {
      set(node, 'stroke', paint(choose([canvas])));
      set(node, 'filter', 'drop-shadow(0 0 1px ' + paint(canvas) + ')');
      continue;
    }
    const outer = connector ? canvas : node.closest('marker, defs') ? canvas : surface(backgrounds(node.getBoundingClientRect(), node));
    const against = fill ? [blend(fill, Number(style.fillOpacity) * alpha(style.fill), outer), outer] : [outer];
    if (Math.min(...against.map(bg => contrastRatio(stroke, bg))) < 3) {
      // Preserve a branch's hue instead of collapsing different colours to black or white.
      const target = choose(against);
      let balanced = target;
      for (let step = 1; step <= 20; step++) {
        const tint = blend(target, step / 20, stroke).map(Math.round) as RGB;
        if (against.every(bg => contrastRatio(tint, bg) >= 3)) { balanced = tint; break; }
      }
      // Some fills and canvases cannot both achieve 3:1 with one stroke.
      // Prioritize the exterior, where the border must separate the shape.
      set(node, 'stroke', paint(contrastRatio(balanced, outer) >= 3 ? balanced : choose([outer])));
    }
    // Filled arrowheads follow the repaired connector colour, while hollow
    // diamonds/triangles keep their semantic fill and geometry.
    if (fill && node.closest('marker') && !node.closest('[data-standard-arrow]')) {
      if (contrastRatio(fill, canvas) < 3) set(node, 'fill', paint(choose([canvas])));
    }
  }
  refreshMotion(svg);
}
