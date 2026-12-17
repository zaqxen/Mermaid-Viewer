import { clearRoute, followRoute, routeStyle } from './routeTrace';
import { installFind } from './find';
import { arrangeGraphBranch } from './graphLayout';
import { connectorMotion, refreshMotion, markDirections, polishDiagram } from './diagramPresentation';
import { ensureDiagramContrast } from './diagramContrast';
import { presentBlockGrid, type GridBlock, type GridEdge } from './blockPresentation';
import { presentTree, type TreeNode } from './treePresentation';
import { enhanceTables } from './tables';
import mermaid from 'mermaid';
import DOMPurify from 'dompurify';
import type { Block } from './document';
import { presentFlowchart, diagramTypography } from './flowchartPresentation';

declare function acquireVsCodeApi(): { postMessage(message: unknown): void; getState?(): { theme?: string; color?: string; mono?: boolean; animate?: boolean }; setState?(state: { theme: string; color: string; mono: boolean; animate: boolean }): void };
const vscode = acquireVsCodeApi();
const { fontSize: diagramFontSize, style: diagramStyle, dimensions: diagramDimensions, canvasPadding } = diagramTypography(Number.parseFloat(getComputedStyle(document.body).fontSize));
mermaid.initialize({
  startOnLoad: false, securityLevel: 'strict', suppressErrorRendering: true,
  theme: 'base', htmlLabels: false, fontFamily: 'Arial, sans-serif', layout: 'elk', look: 'classic',
  // Align paths instead of averaging branches; retain depth-first loop ordering.
  elk: { nodePlacementStrategy: 'BRANDES_KOEPF', nodePlacementAlignment: 'LEFTDOWN', straightenEdges: true },
  themeCSS: diagramStyle,
  themeVariables: {
    ...Object.fromEntries(['#b8d8eb', '#f5c4c8', '#c6e2c1', '#f7ddb0', '#d4c6e8', '#bce3db', '#f3cbb5', '#ccd5ee', '#e7d5b5', '#e6c5db', '#d9e6b9', '#bfe0e5'].map((color, index) => [`pie${index + 1}`, color])),
    background: '#383838', primaryColor: '#0e283e', primaryTextColor: '#80c7ff',
    primaryBorderColor: '#40515d', lineColor: '#9b9b9b', textColor: '#80c7ff',
    edgeLabelBackground: '#202123', fontFamily: 'Arial, sans-serif', fontSize: `${diagramFontSize}px`
  },
  flowchart: { htmlLabels: false, curve: 'rounded', ...diagramDimensions },
  secure: ['secure', 'securityLevel', 'startOnLoad', 'suppressErrorRendering', 'maxTextSize', 'maxEdges', 'dompurifyConfig', 'flowchart', 'htmlLabels', 'themeCSS'],
  maxTextSize: 50000, maxEdges: 500
});
const root = document.getElementById('document')!;
const refreshFind = installFind(root);
const documentActions = document.createElement('nav');
documentActions.className = 'document-actions'; documentActions.setAttribute('aria-label', 'Markdown actions');
documentActions.append(iconButton('Edit Markdown', 'M15 4l5 5M4 20l5-1L21 7a2 2 0 0 0-5-5L4 14v6z', () => vscode.postMessage({ type: 'edit' })));
type ThemeMode = 'auto' | 'dark' | 'light';
const savedTheme = vscode.getState?.()?.theme;
let themeMode: ThemeMode = savedTheme === 'dark' || savedTheme === 'light' ? savedTheme : 'auto';
const palettes = {
  black: ['#101113', '#777b82', '#f3f4f6', '#15171a', '#555b65', '#ffffff'],
  gray: ['#45474b', '#85888e', '#eceef1', '#e5e7eb', '#b5bac2', '#374151'],
  white: ['#ffffff', '#aeb4bd', '#202124', '#ffffff', '#818995', '#202124'],
  blue: ['#0e283e', '#40515d', '#80c7ff', '#e8f2ff', '#94b4d0', '#174f7d'],
  green: ['#123b2c', '#50866c', '#a7f3c7', '#e3f5e9', '#75a987', '#185c37'],
  orange: ['#492c14', '#ad8056', '#ffd09a', '#fff0dd', '#ba8a53', '#824500'],
  red: ['#491e25', '#a86670', '#ffb8bf', '#ffe8eb', '#c87a87', '#922738'],
  purple: ['#352248', '#9471b5', '#e3c5ff', '#f2e8fc', '#ad8bc7', '#63368a']
} as const;
type DiagramColor = keyof typeof palettes;
const savedColor = vscode.getState?.()?.color;
let diagramColor: DiagramColor = savedColor && Object.hasOwn(palettes, savedColor) ? savedColor as DiagramColor : 'gray';
let mono = vscode.getState?.()?.mono === true;
let animate = vscode.getState?.()?.animate === true;
const saveState = () => {
  vscode.setState?.({ theme: themeMode, color: diagramColor, mono, animate });
  vscode.postMessage({ type: 'savePreferences', theme: themeMode, color: diagramColor, mono, animate });
};
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
const themeButtons = new Map<ThemeMode, HTMLButtonElement>();
const themeGroup = document.createElement('div'); themeGroup.className = 'theme-options'; themeGroup.setAttribute('role', 'group'); themeGroup.setAttribute('aria-label', 'Preview theme');
for (const [mode, path] of [
  ['auto', 'M3 4h18v13H3zM8 21h8m-4-4v4'],
  ['dark', 'M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z'],
  ['light', 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0']
] as const) {
  const control = iconButton(`${mode[0].toUpperCase() + mode.slice(1)} theme`, path, () => { themeMode = mode; saveState(); applyTheme(); });
  themeButtons.set(mode, control); themeGroup.append(control);
}
const colorPicker = document.createElement('div');
colorPicker.className = 'color-swatches';
colorPicker.setAttribute('role', 'group'); colorPicker.setAttribute('aria-label', 'Diagram color');
const colorButtons = new Map<DiagramColor, HTMLButtonElement>();
for (const color of Object.keys(palettes) as DiagramColor[]) {
  const swatch = button('', () => { diagramColor = color; saveState(); applyTheme(); });
  const label = color[0].toUpperCase() + color.slice(1);
  swatch.title = label; swatch.setAttribute('aria-label', label);
  swatch.style.setProperty('--swatch-color', { gray: '#85888e', blue: '#269fff', black: '#101113', green: '#36a669', red: '#df5264', orange: '#ed963c', white: '#ffffff', purple: '#a56ada' }[color]);
  colorButtons.set(color, swatch); colorPicker.append(swatch);
}
const defaultButton = iconButton('Set as Default Markdown Viewer', 'M4 3h12v18H4zM8 7h4m-4 4h4m3 4 3 3 4-5', () => vscode.postMessage({ type: 'setDefault' }));

const previewOptions = document.createElement('div');
previewOptions.className = 'preview-options'; previewOptions.id = 'preview-options'; previewOptions.hidden = true;
previewOptions.setAttribute('role', 'dialog'); previewOptions.setAttribute('aria-label', 'Preview options');
const closePreviewOptions = (restoreFocus = false) => {
  previewOptions.hidden = true; optionsButton.setAttribute('aria-expanded', 'false');
  if (restoreFocus) optionsButton.focus({ preventScroll: true });
};
const optionsButton = iconButton('More preview options', 'M5 12h.01M12 12h.01M19 12h.01', () => {
  const opening = previewOptions.hidden;
  previewOptions.hidden = !opening; optionsButton.setAttribute('aria-expanded', String(opening));
});
optionsButton.querySelector('path')?.setAttribute('stroke-linecap', 'round');
optionsButton.setAttribute('aria-haspopup', 'dialog'); optionsButton.setAttribute('aria-expanded', 'false');
optionsButton.setAttribute('aria-controls', previewOptions.id);
const themeLabel = document.createElement('span'); themeLabel.textContent = 'Appearance';
const colorLabel = document.createElement('div'); colorLabel.className = 'color-options'; colorLabel.textContent = 'Diagram color';
colorLabel.append(colorPicker);
const fontGroup = document.createElement('div');
fontGroup.className = 'font-options';
fontGroup.setAttribute('role', 'radiogroup');
fontGroup.setAttribute('aria-label', 'Preview font');
for (const name of ['Default', 'Mono']) {
  const label = document.createElement('label');
  const radio = document.createElement('input');
  radio.type = 'radio'; radio.name = 'preview-font'; radio.value = name;
  radio.addEventListener('change', () => {
    mono = name === 'Mono'; saveState(); applyTheme();
  });
  label.append(radio, name); fontGroup.append(label);
}
const animationButton = iconButton('Animate diagrams', 'M43 10h10m-7-7 7 7-7 7', () => {
  animate = !animate;
  updateAnimation();
  saveState();
});
const previewArrow = animationButton.querySelector('svg')!;
previewArrow.setAttribute('viewBox', '0 0 56 20');
const shaft = document.createElementNS('http://www.w3.org/2000/svg', 'path');
shaft.setAttribute('d', 'M2 10H43');
shaft.setAttribute('stroke-width', '3');
previewArrow.prepend(shaft);
for (const phase of [-1, 0, 1]) {
  const band = shaft.cloneNode() as SVGPathElement;
  band.classList.add('flow-preview');
  band.setAttribute('transform', 'translate(0 ' + phase + ')');
  band.style.setProperty('--phase', phase + 'px');
  previewArrow.append(band);
}
animationButton.className = 'animation-switch';
animationButton.removeAttribute('title');
animationButton.setAttribute('role', 'switch');
function updateAnimation() {
  animationButton.setAttribute('aria-checked', String(animate));
  document.documentElement.toggleAttribute('data-animate-diagrams', animate);
  if (animate) for (const drawing of root.querySelectorAll('.drawing')) {
    const svg = drawing.shadowRoot?.querySelector('svg');
    if (svg) refreshMotion(svg);
  }
}
const reloadButton = button('Reload', () => { vscode.postMessage({ type: 'reload' }); closePreviewOptions(true); });
previewOptions.append(themeLabel, themeGroup, colorLabel, fontGroup, animationButton, reloadButton, defaultButton);
documentActions.append(optionsButton, previewOptions);
document.addEventListener('pointerdown', event => {
  if (!documentActions.contains(event.target as Node)) closePreviewOptions();
});
documentActions.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !previewOptions.hidden) {
    event.preventDefault(); event.stopPropagation(); closePreviewOptions(true);
  }
});
documentActions.addEventListener('focusout', event => {
  if (event.relatedTarget && !documentActions.contains(event.relatedTarget as Node)) closePreviewOptions();
});
root.before(documentActions);
function applyTheme() {
  updateAnimation();
  document.documentElement.dataset.mono = String(mono);
  for (const radio of fontGroup.querySelectorAll('input')) {
    radio.checked = radio.value === (mono ? 'Mono' : 'Default');
  }
  for (const [color, control] of colorButtons) control.setAttribute('aria-pressed', String(color === diagramColor));
  const lightHost = document.body.classList.contains('vscode-light') || document.body.classList.contains('vscode-high-contrast-light');
  const darkHost = document.body.classList.contains('vscode-dark') || document.body.classList.contains('vscode-high-contrast');
  document.documentElement.dataset.theme = themeMode === 'auto' ? (lightHost ? 'light' : darkHost || systemTheme.matches ? 'dark' : 'light') : themeMode;
  document.documentElement.dataset.themeMode = themeMode;
  document.documentElement.dataset.diagramColor = diagramColor;
  const palette = palettes[diagramColor];
  const offset = document.documentElement.dataset.theme === 'light' ? 3 : 0;
  // Lift shape fills slightly above the original badge and table palette.
  const base = palette[offset];
  const shape = base.replace(/[0-9a-f]{2}/gi, pair => Math.min(255, parseInt(pair, 16) + 8).toString(16).padStart(2, '0'));
  document.documentElement.style.setProperty('--diagram-base-fill', base);
  document.documentElement.style.setProperty('--diagram-pill-fill', base === '#ffffff' ? '#f7f7f7' : base);
  document.documentElement.style.setProperty('--diagram-decision-fill', shape);
  document.documentElement.style.setProperty('--diagram-node-fill', shape);
  for (const [index, name] of ['--diagram-node-border', '--diagram-text'].entries()) {
    document.documentElement.style.setProperty(name, palette[offset + 1 + index]);
  }
  for (const [mode, control] of themeButtons) control.setAttribute('aria-pressed', String(mode === themeMode));
  for (const drawing of root.querySelectorAll<HTMLElement>('.drawing')) {
    const svg = drawing.shadowRoot?.querySelector('svg');
    if (svg) ensureDiagramContrast(svg);
  }
}
new MutationObserver(() => { if (themeMode === 'auto') applyTheme(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
systemTheme.addEventListener('change', () => { if (themeMode === 'auto') applyTheme(); });
applyTheme();
const elements = new Map<string, HTMLElement>();
const fitters = new Map<string, () => void>();
new ResizeObserver(() => { for (const fit of fitters.values()) fit(); }).observe(root);
let renderCounter = 0;
let renderQueue = Promise.resolve();
let openMenu: { container: HTMLElement; close: () => void } | undefined;
let fullscreen: { card: HTMLElement; close: () => void } | undefined;
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) fullscreen?.close();
  else for (const fit of fitters.values()) fit();
});

document.addEventListener('pointerdown', event => {
  if (!event.composedPath().some(item => item instanceof HTMLElement && item.classList.contains('viewport'))) clearRoute();
  if (openMenu && !openMenu.container.contains(event.target as Node)) openMenu.close();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    clearRoute();
    if (openMenu) openMenu.close();
    else fullscreen?.close();
    event.preventDefault();
  }
  if (event.key === 'Tab' && fullscreen) {
    const targets = Array.from(fullscreen.card.querySelectorAll<HTMLElement>('button, [tabindex="0"]')).filter(el => el.getClientRects().length);
    const first = targets[0], last = targets.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
});

async function imageData(svg: SVGSVGElement, style: string): Promise<string> {
  const bounds = svg.viewBox.baseVal;
  if (!bounds.width || !bounds.height) throw new Error('Diagram has no image bounds.');
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.querySelector('.route-pulse')?.remove();
  clone.querySelectorAll('.flow-stripes').forEach(group => group.remove());
  for (const name of ['--diagram-bg', '--diagram-pill-fill', '--diagram-node-fill', '--diagram-node-border', '--diagram-text', '--diagram-line', '--diagram-decision-fill', '--diagram-error']) {
    clone.style.setProperty(name, getComputedStyle(svg).getPropertyValue(name));
  }
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(bounds.width)); clone.setAttribute('height', String(bounds.height));
  clone.style.width = `${bounds.width}px`; clone.style.height = `${bounds.height}px`; clone.style.maxWidth = 'none';
  clone.style.setProperty('background', 'transparent', 'important');
  const css = document.createElementNS('http://www.w3.org/2000/svg', 'style'); css.textContent = style; clone.append(css);
  // Export the entire unpanned diagram, with a bounded pixel count for large charts.
  const factor = Math.min(2, 8192 / bounds.width, 8192 / bounds.height, Math.sqrt(16000000 / (bounds.width * bounds.height)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(bounds.width * factor)); canvas.height = Math.max(1, Math.ceil(bounds.height * factor));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Image export is unavailable.');
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error('Unable to prepare the diagram image.')); img.src = url; });
    context.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png').split(',')[1];
  } finally { URL.revokeObjectURL(url); }
}

function button(label: string, action: () => void): HTMLButtonElement {
  const el = document.createElement('button');
  el.type = 'button'; el.textContent = label;
  // Pointer actions preserve the current keyboard focus. Keyboard activation
  // still uses native button behavior, including Tab, Space and Enter.
  el.addEventListener('mousedown', event => event.preventDefault());
  el.addEventListener('click', action);
  return el;
}

function iconButton(label: string, pathData: string, action: () => void): HTMLButtonElement {
  const control = button('', action); control.className = 'icon-button'; control.title = label; control.setAttribute('aria-label', label);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', pathData); svg.append(path); control.append(svg);
  return control;
}

// Mermaid diagram types use different selectors. Bind the shared base palette
// in their generated CSS/paint attributes so they all follow the preview theme.
function bindDiagramPalette(svgRoot: ShadowRoot) {
  const paints = [
    ['#383838', '--diagram-bg'], ['#0e283e', '--diagram-node-fill'], ['#40515d', '--diagram-node-border'],
    ['#80c7ff', '--diagram-text'], ['#9b9b9b', '--diagram-line'], ['#202123', '--diagram-decision-fill']
  ];
  const css = (value: string) => paints.reduce((text, [hex, variable]) => text.replace(new RegExp(`(^|[:\\s])${hex}\\b`, 'gi'), `$1var(${variable},${hex})`), value);
  for (const style of svgRoot.querySelectorAll('style')) style.textContent = css(style.textContent ?? '');
  for (const node of svgRoot.querySelectorAll('*')) {
    for (const name of ['fill', 'stroke', 'stop-color', 'color', 'style']) {
      const value = node.getAttribute(name);
      if (!value) continue;
      const paint = paints.find(([hex]) => value.toLowerCase() === hex);
      node.setAttribute(name, paint ? `var(${paint[1]},${paint[0]})` : name === 'style' ? css(value) : value);
    }
  }
}

function card(block: Extract<Block, { kind: 'diagram' }>): HTMLElement {
  const el = document.createElement('section');
  el.className = 'diagram-card'; el.dataset.id = block.id;
  el.setAttribute('aria-label', 'Mermaid diagram');
  const body = document.createElement('div'); body.className = 'card-body';
  const viewport = document.createElement('div'); viewport.className = 'viewport';
  viewport.tabIndex = 0; viewport.setAttribute('aria-label', 'Diagram. Drag to pan. Use plus, minus and zero keys to zoom or reset.');
  const drawing = document.createElement('div'); drawing.className = 'drawing'; viewport.append(drawing);
  drawing.style.padding = `${canvasPadding}px`;
  // SVG styles stay inside their own card, even with diagram theme directives.
  const svgRoot = drawing.attachShadow({ mode: 'open' });
  let scale = 1, x = 0, y = 0;
  const transform = () => { drawing.style.transform = `translate(${x}px, ${y}px) scale(${scale})`; };
  const zoom = (factor: number) => { scale = Math.max(0.2, Math.min(5, scale * factor)); transform(); };
  const reset = () => { scale = 1; x = y = 0; transform(); };
  const actions = document.createElement('div'); actions.className = 'chart-actions';
  const menu = document.createElement('div'); menu.className = 'chart-menu'; menu.hidden = true; menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Diagram actions'); menu.id = `menu-${block.id}`;
  const closeMenu = () => {
    if (menu.contains(document.activeElement)) more.focus({ preventScroll: true });
    menu.hidden = true; more.setAttribute('aria-expanded', 'false'); el.classList.remove('has-menu');
    if (openMenu?.container === actions) openMenu = undefined;
  };
  const showMenu = () => {
    openMenu?.close(); menu.hidden = false; more.setAttribute('aria-expanded', 'true'); el.classList.add('has-menu');
    openMenu = { container: actions, close: closeMenu };
  };
  const more = button('⋯', () => {
    if (!menu.hidden) closeMenu();
    else { showMenu(); if (document.activeElement === more) (download.disabled ? copy : download).focus({ preventScroll: true }); }
  });
  more.className = 'icon-button'; more.setAttribute('aria-label', 'More diagram actions'); more.title = 'More diagram actions';
  more.setAttribute('aria-haspopup', 'menu'); more.setAttribute('aria-expanded', 'false'); more.setAttribute('aria-controls', menu.id);
  const download = button('Download as image', () => {
    closeMenu();
    const svg = svgRoot.querySelector('svg');
    if (!svg) return;
    download.disabled = true;
    status.textContent = 'Preparing image…';
    void imageData(svg, diagramStyle).then(data => {
      vscode.postMessage({ type: 'download', id: block.id, data });
    }).catch(() => { status.textContent = 'Unable to export this diagram.'; }).finally(() => { download.disabled = false; });
  });
  download.disabled = true; download.setAttribute('role', 'menuitem');
  const copy = button('Copy as Code', () => { closeMenu(); vscode.postMessage({ type: 'copy', id: block.id }); });
  copy.setAttribute('role', 'menuitem'); menu.append(download, copy);
  more.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); showMenu(); (event.key === 'ArrowDown' && !download.disabled ? download : copy).focus({ preventScroll: true }); }
  });
  menu.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const items = [download, copy].filter(item => !item.disabled);
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    items[(index + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus({ preventScroll: true });
  });
  let placeholder: HTMLElement | undefined;
  let restoreFocus: HTMLElement | null = null;
  let restoreScroll = { x: 0, y: 0 }, previousOverflow = '';
  const exitFullscreen = () => {
    if (!placeholder) return;
    if (document.fullscreenElement === el) void document.exitFullscreen().catch(() => {});
    closeMenu(); el.classList.remove('is-fullscreen'); el.removeAttribute('role'); el.removeAttribute('aria-modal');
    placeholder.remove(); placeholder = undefined; document.body.style.overflow = previousOverflow;
    fullscreenButton.setAttribute('aria-label', 'Show chart in full screen'); fullscreenButton.title = 'Show chart in full screen';
    fullscreenButton.setAttribute('aria-pressed', 'false'); fullscreen = undefined;
    fitters.get(block.id)?.(); window.scrollTo(restoreScroll.x, restoreScroll.y);
    if (restoreFocus?.isConnected) restoreFocus.focus({ preventScroll: true });
  };
  const fullscreenButton = button('', () => {
    closeMenu();
    if (placeholder) { exitFullscreen(); return; }
    fullscreen?.close(); restoreFocus = document.activeElement as HTMLElement;
    restoreScroll = { x: window.scrollX, y: window.scrollY }; previousOverflow = document.body.style.overflow;
    placeholder = document.createElement('div'); placeholder.className = 'diagram-placeholder'; placeholder.style.height = `${el.offsetHeight}px`; el.before(placeholder);
    el.classList.add('is-fullscreen'); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); document.body.style.overflow = 'hidden';
    fullscreenButton.setAttribute('aria-label', 'Exit full screen'); fullscreenButton.title = 'Exit full screen'; fullscreenButton.setAttribute('aria-pressed', 'true');
    fullscreen = { card: el, close: exitFullscreen }; fitters.get(block.id)?.(); viewport.focus({ preventScroll: true });
    // Embedded VS Code webviews may disallow native fullscreen; the expanded
    // chart overlay remains usable in that case, with the same Escape behavior.
    if (el.requestFullscreen) void el.requestFullscreen().catch(() => {});
  });
  fullscreenButton.className = 'icon-button'; fullscreenButton.setAttribute('aria-label', 'Show chart in full screen'); fullscreenButton.title = 'Show chart in full screen'; fullscreenButton.setAttribute('aria-pressed', 'false');
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); icon.setAttribute('viewBox', '0 0 24 24'); icon.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5'); icon.append(path); fullscreenButton.append(icon);
  actions.append(more, fullscreenButton, menu);
  const status = document.createElement('span'); status.className = 'status'; status.setAttribute('role', 'status');
  body.append(viewport); el.append(actions, status, body);
  viewport.addEventListener('keydown', event => {
    if (event.key === '+' || event.key === '=') zoom(1.2);
    else if (event.key === '-') zoom(1 / 1.2);
    else if (event.key === '0') reset();
    else return;
    event.preventDefault();
  });
  viewport.addEventListener('wheel', event => {
    if (!event.ctrlKey) return;
    event.preventDefault(); zoom(event.deltaY < 0 ? 1.1 : 1 / 1.1);
  }, { passive: false });
  let drag: { id: number; x: number; y: number; moved: boolean; node?: SVGGElement } | undefined;
  viewport.addEventListener('pointerdown', event => {
    if (event.composedPath().some(target => target instanceof Element && target.matches('.tree-toggle'))) return;
    if (event.button !== 0) return;
    event.preventDefault(); viewport.setPointerCapture(event.pointerId);
    // Capture redirects pointerup to the viewport, so remember the original shape.
    const node = event.composedPath().find((part): part is SVGGElement =>
      part instanceof SVGGElement && part.classList.contains('node'));
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, node, moved:false };
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 4) return;
    drag.moved = true;
    x += event.clientX - drag.x; y += event.clientY - drag.y;
    drag.x = event.clientX; drag.y = event.clientY; transform();
  });
  viewport.addEventListener('pointerup', event => {
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 4) followRoute(drag.node);
    drag = undefined;
  });
  viewport.addEventListener('lostpointercapture', () => { drag = undefined; });
  svgRoot.textContent = 'Rendering diagram…';
  renderQueue = renderQueue.then(async () => {
    if (!el.isConnected) return;
    try {
      const parsed = await mermaid.parse(block.renderSource);
      const isFlowchart = parsed.diagramType.startsWith('flowchart');
      let renderSource = block.renderSource;
      if (parsed.diagramType.startsWith('state')) {
        // Mermaid state labels understand <br>, but treat a pasted literal \n
        // as text. Normalize declared labels only, preserving copied source.
        renderSource = renderSource.replace(/(^[ \t\u00a0]*state[ \t]+")((?:\\.|[^"\r\n])*)("[ \t]+as\b)/gm,
          (_match, prefix: string, label: string, suffix: string) => prefix + label.replace(/(?<!\\)\\n/g, '<br/>') + suffix);
      }
      if (isFlowchart) {
        const presentation = presentFlowchart(block.renderSource);
        // Unusual Mermaid syntax keeps its original rendering if the optional
        // presentation rewrite cannot be parsed. Never repair invalid source.
        try { await mermaid.parse(presentation); renderSource = presentation; } catch { /* keep original */ }
      }
      // Mindmaps require their compound force layout; the global ELK override
      // crashes on their node data. Reset on every queued render to avoid
      // leaking this choice into the next diagram.
      mermaid.mermaidAPI.updateSiteConfig({ layout: parsed.diagramType === 'mindmap' ? 'cose-bilkent' : 'elk' });
      const { svg } = await mermaid.render(`diagram-${++renderCounter}`, renderSource);
      let treeRoot: TreeNode | undefined;
      if (parsed.diagramType === 'treeView') {
        const diagram = await mermaid.mermaidAPI.getDiagramFromText(renderSource);
        treeRoot = (diagram.db as unknown as { getRoot(): TreeNode }).getRoot();
      }
      let blockGrid: { blocks: GridBlock[]; edges: GridEdge[]; columns: number } | undefined;
      if (parsed.diagramType === 'block') {
        const diagram = await mermaid.mermaidAPI.getDiagramFromText(renderSource);
        const db = diagram.db as unknown as { getBlocks(): GridBlock[]; getEdges(): GridEdge[]; getColumns(id: string): number };
        blockGrid = { blocks: db.getBlocks(), edges: db.getEdges(), columns: db.getColumns('root') };
      }
      if (!el.isConnected) return;
      // Defense in depth: strip navigation and external-resource attributes from SVG.
      svgRoot.innerHTML = DOMPurify.sanitize(svg, {
        USE_PROFILES: { svg: true, svgFilters: true },
        FORBID_TAGS: ['a', 'image', 'foreignObject', 'script', 'iframe'],
        FORBID_ATTR: ['href', 'xlink:href', 'src', 'onload', 'onclick']
      });
      // Mermaid can leave its internal quote token in SVG text. Repair text only.
      if (isFlowchart && renderSource.includes('#quot;')) {
        const walker = document.createTreeWalker(svgRoot, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const text = walker.currentNode as Text;
          if (text.parentElement?.closest('text')) text.data = text.data.replaceAll('\ufb02\u00b0quot\u00b6\u00df', '"');
        }
      }
      svgRoot.querySelector('svg')?.setAttribute('data-presentation', isFlowchart ? 'flowchart' : parsed.diagramType.startsWith('state') ? 'state' : parsed.diagramType === 'block' ? 'block' : 'other');
      for (const node of svgRoot.querySelectorAll('*')) {
        for (const attr of Array.from(node.attributes)) {
          if (/(?:https?:|file:|data:|@import|javascript:)/i.test(attr.value)) node.removeAttribute(attr.name);
        }
      }
      const style = document.createElement('style'); style.textContent = diagramStyle + connectorMotion + routeStyle(svgRoot.querySelector('svg')?.id ?? '');
      svgRoot.append(style);
      bindDiagramPalette(svgRoot);
      if (isFlowchart) {
        for (const path of svgRoot.querySelectorAll<SVGPathElement>('marker[id*="pointEnd"] path')) {
          path.setAttribute('d', (path.getAttribute('d') ?? '').replace(/[zZ]\s*$/, ''));
        }
      }
      const svgElement = svgRoot.querySelector('svg');
      if (svgElement) {
        if (treeRoot) {
          const tree = presentTree(svgElement, treeRoot, diagramFontSize, () => {
            fitters.get(block.id)?.(); ensureDiagramContrast(svgElement); refreshFind();
          });
          if (tree) {
            drawing.classList.add('tree-drawing');
            const controls = document.createElement('div'); controls.className = 'tree-controls';
            controls.setAttribute('role', 'group'); controls.setAttribute('aria-label', 'Tree controls');
            controls.append(button('Expand all', tree.expandAll), button('Collapse all', tree.collapseAll));
            body.prepend(controls);
          }
        }
        if (blockGrid) presentBlockGrid(svgElement, blockGrid.blocks, blockGrid.edges, blockGrid.columns, diagramFontSize);
        if ((parsed.diagramType.startsWith('state') || isFlowchart) && /^\s*(?:direction|flowchart|graph)\s+LR\s*;?\s*$/m.test(renderSource)) arrangeGraphBranch(svgElement);
        polishDiagram(svgElement);
        markDirections(svgElement);
        const fit = () => {
          const bounds = svgElement.viewBox.baseVal;
          if (!bounds.width || !bounds.height) return;
          // Never upscale a small SVG merely to fill the panel or fullscreen.
          const controlsHeight = body.querySelector<HTMLElement>('.tree-controls')?.offsetHeight ?? 0;
          const width = Math.min(bounds.width, Math.max(100, body.clientWidth - canvasPadding * 2), placeholder ? Math.max(100, body.clientHeight - controlsHeight - canvasPadding * 2) * bounds.width / bounds.height : Infinity);
          const height = `${Math.max(160, Math.min(12000, bounds.height * width / bounds.width + canvasPadding * 2 + controlsHeight))}px`;
          if (svgElement.style.width === `${width}px` && (placeholder || body.style.height === height)) return;
          const anchor = Array.from(root.querySelectorAll<HTMLElement>('[data-id]')).find(node => node.getBoundingClientRect().bottom > 0);
          const top = anchor?.getBoundingClientRect().top ?? 0;
          svgElement.style.width = `${width}px`;
          svgElement.style.height = 'auto';
          // Both modes retain the same footprint. Tall diagrams scroll with the
          // document instead of being squeezed into a small fixed viewport.
          if (!placeholder) body.style.height = height;
          if (anchor) window.scrollBy(0, anchor.getBoundingClientRect().top - top);
        };
        fit(); fitters.set(block.id, fit);
        ensureDiagramContrast(svgElement);
      }
      el.dataset.rendered = 'true'; refreshFind();
      download.disabled = false;
    } catch (error) {
      svgRoot.replaceChildren();
      const message = document.createElement('pre'); message.className = 'error';
      message.textContent = `Unable to render this Mermaid diagram.\n\n${error instanceof Error ? error.message : String(error)}`;
      message.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;color:var(--diagram-error,#ffb4ab);font:13px/1.5 monospace;margin:0;max-height:320px;overflow:auto';
      message.setAttribute('role', 'alert'); svgRoot.append(message); el.dataset.rendered = 'error'; refreshFind();
    }
  });
  return el;
}

function update(blocks: Block[]) {
  clearRoute();
  const active = document.activeElement as HTMLElement | null;
  const anchors = Array.from(root.querySelectorAll<HTMLElement>('[data-id]'))
    .filter(el => el.getBoundingClientRect().bottom > 0)
    .map(el => ({ id: el.dataset.id!, top: el.getBoundingClientRect().top }));
  const wanted = new Set(blocks.flatMap(b => [b.id, ...(b.kind === 'prose' ? b.diagrams?.map(d => d.id) ?? [] : [])]));
  for (const [id, el] of elements) if (!wanted.has(id)) {
    if (fullscreen?.card === el || el.contains(fullscreen?.card ?? null)) fullscreen?.close();
    if (openMenu && el.contains(openMenu.container)) openMenu.close();
    el.remove(); elements.delete(id); fitters.delete(id);
  }
  let cursor = root.firstElementChild;
  for (const block of blocks) {
    let el = elements.get(block.id);
    if (!el) {
      if (block.kind === 'diagram') el = card(block);
      else {
        el = document.createElement('div'); el.className = 'prose';
        el.innerHTML = DOMPurify.sanitize(block.html, { FORBID_TAGS: ['img', 'a', 'script', 'style', 'iframe'] });
        enhanceTables(el, () => refreshFind());
        for (const link of el.querySelectorAll<HTMLElement>('[data-file-link], [data-external-link]')) {
          const open = () => vscode.postMessage(link.dataset.externalLink ? { type: 'openExternal', url: link.dataset.externalLink } : { type: 'openFile', path: link.dataset.fileLink });
          link.addEventListener('click', open);
          link.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
          });
        }
        for (const placeholder of el.querySelectorAll<HTMLElement>('.markdown-image')) {
          const source = placeholder.dataset.imageSrc ?? '';
          const alt = placeholder.dataset.imageAlt ?? '';
          const remote = placeholder.dataset.imageRemote === 'true';
          const load = () => {
            const img = document.createElement('img'); img.alt = alt; img.referrerPolicy = 'no-referrer';
            img.addEventListener('error', () => { placeholder.textContent = alt; });
            img.src = source; placeholder.replaceChildren(img);
          };
          if (remote && /^https?:\/\//i.test(source)) {
            const allow = button(`Load external image: ${alt || source}`, load);
            allow.title = source; placeholder.replaceChildren(allow);
          } else if (!remote && /^(?:https?:|vscode-webview:|vscode-resource:)/i.test(source)) load();
        }
        for (const diagram of block.diagrams ?? []) {
          let child = elements.get(diagram.id);
          if (!child) { child = card(diagram); elements.set(diagram.id, child); }
          el.querySelector(`[data-diagram-slot="${diagram.id}"]`)?.replaceWith(child);
        }
      }
      el.dataset.id = block.id; elements.set(block.id, el);
    }
    if (el !== cursor) root.insertBefore(el, cursor);
    cursor = el.nextElementSibling;
  }
  refreshFind();
  if (active?.isConnected && document.activeElement !== active) active.focus({ preventScroll: true });
  const anchor = anchors.find(a => elements.has(a.id));
  if (anchor) window.scrollBy(0, elements.get(anchor.id)!.getBoundingClientRect().top - anchor.top);
}
window.addEventListener('message', event => {
  const message = event.data;
  if (message?.type === 'preferences' && ['auto', 'dark', 'light'].includes(message.theme) && Object.hasOwn(palettes, message.color)) {
    themeMode = message.theme; diagramColor = message.color; mono = message.mono === true;
    if (typeof message.animate === 'boolean') animate = message.animate;

    vscode.setState?.({ theme: themeMode, color: diagramColor, mono, animate });
    applyTheme();
  }
  if (message?.type === 'document' && Array.isArray(message.blocks)) update(message.blocks);
  if (message?.type === 'copied') {
    const status = elements.get(message.id)?.querySelector('.status');
    if (status) status.textContent = message.ok ? 'Copied' : 'Copy failed';
  }
  if (message?.type === 'downloaded') {
    const status = elements.get(message.id)?.querySelector('.status');
    if (status) status.textContent = message.cancelled ? '' : message.ok ? 'Image saved' : 'Unable to save image';
  }
});
vscode.postMessage({ type: 'ready' });
