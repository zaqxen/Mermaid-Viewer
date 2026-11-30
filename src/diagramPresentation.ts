/** Shared SVG finishing. Preserve semantic markers (diamonds, circles, etc.)
 * and only straighten routes that are already collinear in Mermaid's layout.
 */
export function polishDiagram(svg: SVGSVGElement) {
  for (const marker of svg.querySelectorAll<SVGMarkerElement>('marker')) {
    if (!/(?:pointStart|pointEnd|stateDiagram-barbEnd)$/.test(marker.id)) continue;
    marker.setAttribute('viewBox', '0 0 10 10');
    marker.setAttribute('refX', '9'); marker.setAttribute('refY', '5');
    marker.setAttribute('markerWidth', '10'); marker.setAttribute('markerHeight', '10');
    marker.setAttribute('markerUnits', 'userSpaceOnUse'); marker.setAttribute('orient', 'auto-start-reverse');
    marker.setAttribute('data-standard-arrow', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M1,1 L9,5 L1,9');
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
}
