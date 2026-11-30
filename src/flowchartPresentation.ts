/** Render-only conversion of basic rectangles/decisions to rounded boxes.
 * Decisions retain their distinction through a dashed outline. Mermaid still validates the original first.
 * Quoted labels, comments, metadata, and all other shapes stay untouched.
 */
export function presentFlowchart(source: string): string {
  let result = '';
  const decisions = new Set<string>();
  let i = 0;
  while (i < source.length) {
    if (i === 0 || source[i - 1] === '\n') {
      const lineEnd = source.indexOf('\n', i);
      const next = lineEnd < 0 ? source.length : lineEnd;
      if (/^\s*(?:subgraph|classDef|class|style|linkStyle|click|direction|end|accTitle|accDescr)\b/.test(source.slice(i, next))) {
        result += source.slice(i, next); i = next; continue;
      }
    }
    if (source.startsWith('%%', i)) {
      const end = source.indexOf('\n', i);
      const next = end < 0 ? source.length : end;
      result += source.slice(i, next); i = next; continue;
    }
    if (source[i] === '"' || source[i] === '`') {
      const quote = source[i];
      const start = i++;
      while (i < source.length) {
        if (source[i] === '\\') { i += 2; continue; }
        if (source[i++] === quote) break;
      }
      result += source.slice(start, i); continue;
    }
    const decision = source[i] === '{' && source[i + 1] !== '{';
    const rectangle = source[i] === '[' && !'[(/\\>'.includes(source[i + 1] ?? '[');
    if ((decision || rectangle) && source[i - 1] !== '@' && source[i - 1] !== '{'
      && /[\w\u0080-\uFFFF]/.test(source[i - 1] ?? '')) {
      const close = decision ? '}' : ']';
      let end = i + 1;
      let quoted = false;
      while (end < source.length) {
        if (source[end] === '"' && source[end - 1] !== '\\') quoted = !quoted;
        if (!quoted && (source[end] === close || source[end] === '\n')) break;
        end++;
      }
      if (source[end] === close && (decision || source[end + 1] !== ']')) {
        const label = source.slice(i + 1, end);
        const quotedLabel = label.trimStart().startsWith('"') ? label : `"${label.replace(/"/g, '#quot;')}"`;
        result += `(${quotedLabel})`;
        if (decision) {
          const id = source.slice(0, i).match(/([\w.\-\u0080-\uFFFF]+)$/)?.[1];
          if (id) decisions.add(id);
        }
        i = end + 1; continue;
      }
    }
    result += source[i++];
  }
  return result + (decisions.size ? `\nclass ${[...decisions].join(',')} mbpDecision\n` : '');
}

/** Trusted CSS is applied inside each diagram's shadow root, after sanitization. */
export const referenceFlowchartStyle = `
  svg { display:block; overflow:visible; font-family:Arial,sans-serif; }
  .node, .node rect, .node path { filter:none !important; }
  .node > rect { rx:var(--diagram-node-radius,22px); ry:var(--diagram-node-radius,22px); fill:var(--diagram-node-fill,#0e283e) !important; stroke:var(--diagram-node-border,#40515d) !important; stroke-width:1.2px !important; }
  .node.mbpDecision > rect { fill:var(--diagram-decision-fill,#202123) !important; stroke:var(--diagram-text,#80c7ff) !important; stroke-dasharray:2 3 !important; }
  .node .label rect { fill:transparent !important; stroke:none !important; }
  .node .label, .node text, .node tspan, .edgeLabel text, .edgeLabel tspan {
    fill:var(--diagram-text,#80c7ff) !important; color:var(--diagram-text,#80c7ff) !important; font-family:Arial,sans-serif !important; font-weight:600 !important;
  }
  .flowchart-link, .transition { stroke:var(--diagram-line,#9b9b9b) !important; stroke-width:1.5px !important; }
  marker[data-standard-arrow] path { fill:none !important; stroke:var(--diagram-line,#9b9b9b) !important; stroke-width:1.5px !important; }
  svg[data-presentation="flowchart"] .edgeLabel .labelBkg, svg[data-presentation="flowchart"] .edgeLabel .label-container, svg[data-presentation="flowchart"] .edgeLabel rect.background { fill:var(--diagram-decision-fill,#202123) !important; stroke:var(--diagram-text,#80c7ff) !important; stroke-width:1.2px; rx:var(--diagram-pill-radius,20px); ry:var(--diagram-pill-radius,20px); opacity:1 !important; }
  svg[data-presentation="state"] .edgeLabel rect { fill:transparent !important; stroke:none !important; }
  svg[data-presentation="state"] .edgeLabel text { transform:translateY(-0.65em); }
  .edgeLabel { background:transparent !important; }
  svg .slice { fill:#263238 !important; }
  svg [class*="bar-plot-"] rect { fill:var(--diagram-node-border,#40515d) !important; stroke:var(--diagram-node-border,#40515d) !important; }
  svg [class*="line-plot-"] path { stroke:var(--diagram-line,#9b9b9b) !important; }
  .actor, .actor-top, .actor-bottom, .note, .labelBox { fill:var(--diagram-node-fill,#0e283e) !important; stroke:var(--diagram-node-border,#40515d) !important; }
  .messageLine0, .messageLine1, .loopLine, .actor-line { stroke:var(--diagram-line,#9b9b9b) !important; }
  .messageText, .loopText, .noteText { fill:var(--diagram-text,#80c7ff) !important; }
  .arrowheadPath { fill:var(--diagram-line,#9b9b9b) !important; stroke:var(--diagram-line,#9b9b9b) !important; }
`;

/** Match Markdown text at natural diagram scale, with a 16px automatic ceiling. */
export function diagramTypography(markdownSize: number) {
  const fontSize = Math.min(16, Number.isFinite(markdownSize) && markdownSize > 0 ? markdownSize : 14);
  const scale = fontSize / 20;
  return {
    fontSize, scale, canvasPadding: 24 * scale,
    dimensions: { nodeSpacing: 56 * scale, rankSpacing: 56 * scale, padding: 32 * scale, wrappingWidth: 310 * scale, minNodeWidth: 238 * scale },
    style: `${referenceFlowchartStyle}\nsvg { --diagram-node-radius:${22 * scale}px; --diagram-pill-radius:${20 * scale}px; }\nsvg text, svg tspan { font-size:${fontSize}px !important; fill:var(--diagram-text,#80c7ff) !important; }`
  };
}
