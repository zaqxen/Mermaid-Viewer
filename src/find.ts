// Range overlays highlight HTML and shadow-root SVG text without changing the document.
export function installFind(root: HTMLElement) {
  const bar = document.createElement('div');
  bar.className = 'find-bar'; bar.hidden = true; bar.setAttribute('role', 'search'); bar.setAttribute('aria-label', 'Find in preview');
  const input = document.createElement('input'); input.type = 'text'; input.placeholder = 'Find in preview'; input.setAttribute('aria-label', 'Find in preview');
  const count = document.createElement('span'); count.className = 'find-count'; count.setAttribute('role', 'status');
  const control = (text: string, label: string, action: () => void) => {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = text; button.title = label; button.setAttribute('aria-label', label); button.addEventListener('click', action); return button;
  };
  let sensitive = false, current = -1, ranges: Range[] = [], returnFocus: HTMLElement | null = null;
  const overlay = document.createElement('div'); overlay.className = 'find-highlights'; overlay.setAttribute('aria-hidden', 'true');
  const paint = () => {
    overlay.replaceChildren();
    if (bar.hidden) return;
    ranges.forEach((range, index) => {
      for (const rect of range.getClientRects()) {
        if (!rect.width || !rect.height || rect.bottom < 0 || rect.top > innerHeight) continue;
        const highlight = document.createElement('span'); highlight.className = index === current ? 'find-hit active' : 'find-hit';
        Object.assign(highlight.style, { left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px' }); overlay.append(highlight);
      }
    });
  };
  const status = () => { count.textContent = ranges.length ? (current + 1) + ' / ' + ranges.length : input.value ? 'No results' : ''; previous.disabled = next.disabled = !ranges.length; paint(); };
  const navigate = (direction: number) => {
    if (!ranges.length) return;
    current = (current + direction + ranges.length) % ranges.length;
    const node = ranges[current].startContainer.parentElement;
    const host = node?.getRootNode();
    (host instanceof ShadowRoot ? host.host : node)?.scrollIntoView({ block: 'center', inline: 'nearest' });
    status();
  };
  const refresh = () => {
    if (bar.hidden) return;
    ranges = []; current = -1;
    if (input.value) {
      const escaped = Array.from(input.value, char => '\\^$.*+?()[]{}|'.includes(char) ? '\\' + char : char).join('');
      const pattern = new RegExp(escaped, sensitive ? 'gu' : 'giu');
      const scan = (container: Node) => {
        const groups = new Map<Element, Text[]>();
        const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const text = walker.currentNode as Text;
          if (!text.parentElement || text.parentElement.closest('style, script, [hidden]') || (text.parentElement.closest('button') && !text.parentElement.closest('.table-sort')) || !text.parentElement.getClientRects().length) continue;
          const group = text.parentElement.closest('p, li, pre, td, th, h1, h2, h3, h4, h5, h6, text') ?? text.parentElement;
          const nodes = groups.get(group) ?? []; nodes.push(text); groups.set(group, nodes);
        }
        for (const nodes of groups.values()) {
          const content = nodes.map(node => node.data).join('');
          for (const match of content.matchAll(pattern)) {
            let offset = 0;
            const range = document.createRange();
            const start = match.index!, end = start + match[0].length;
            let started = false;
            for (const node of nodes) {
              if (!started && start < offset + node.length) { range.setStart(node, start - offset); started = true; }
              if (started && end <= offset + node.length) { range.setEnd(node, end - offset); break; }
              offset += node.length;
            }
            ranges.push(range);
          }
        }
      };
      for (const block of root.children) {
        scan(block);
        for (const drawing of block.querySelectorAll('.drawing')) if (drawing.shadowRoot) scan(drawing.shadowRoot);
      }
    }
    if (ranges.length) current = 0;
    status();
  };
  const caseButton = control('Aa', 'Match case', () => { sensitive = !sensitive; caseButton.setAttribute('aria-pressed', String(sensitive)); refresh(); input.focus(); });
  caseButton.setAttribute('aria-pressed', 'false');
  const previous = control('↑', 'Previous match', () => navigate(-1));
  const next = control('↓', 'Next match', () => navigate(1));
  const close = () => { bar.hidden = true; ranges = []; overlay.replaceChildren(); if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true }); };
  const closeButton = control('×', 'Close find', close);
  bar.append(input, count, caseButton, previous, next, closeButton); document.body.append(overlay, bar);
  input.addEventListener('input', refresh);
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'f') {
      event.preventDefault(); event.stopImmediatePropagation();
      if (bar.hidden) returnFocus = document.activeElement as HTMLElement | null;
      bar.hidden = false; refresh(); input.focus(); input.select();
    } else if (!bar.hidden && event.key === 'Escape') {
      event.preventDefault(); event.stopImmediatePropagation(); close();
    } else if (!bar.hidden && bar.contains(event.target as Node) && event.key === 'Enter') {
      event.preventDefault(); navigate(event.shiftKey ? -1 : 1);
    }
  }, true);
  let frame = 0;
  const schedulePaint = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(paint); };
  document.addEventListener('scroll', schedulePaint, true); window.addEventListener('resize', schedulePaint);
  new MutationObserver(schedulePaint).observe(root, { attributes: true, subtree: true, attributeFilter: ['style', 'class'] });
  return refresh;
}
