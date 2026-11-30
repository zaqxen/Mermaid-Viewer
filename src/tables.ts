export function enhanceTables(root: HTMLElement, changed: () => void) {
  for (const table of root.querySelectorAll<HTMLTableElement>('table')) {
    if (!table.tHead || !table.tBodies.length) continue;
    const frame = document.createElement('div'); frame.className = 'table-frame';
    const scroll = document.createElement('div'); scroll.className = 'table-scroll';
    table.before(frame); frame.append(scroll); scroll.append(table);
    const compact = document.createElement('button');
    compact.type = 'button'; compact.className = 'table-compact'; compact.textContent = '↕';
    compact.title = 'Toggle compact table'; compact.setAttribute('aria-label', 'Toggle compact table'); compact.setAttribute('aria-pressed', 'false');
    compact.addEventListener('click', () => {
      compact.setAttribute('aria-pressed', String(table.classList.toggle('is-compact'))); changed();
    });
    frame.append(compact);
    const headers = Array.from(table.tHead.rows[0].cells);
    const columns = document.createElement('colgroup');
    headers.forEach(() => columns.append(document.createElement('col'))); table.prepend(columns);
    const compare = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
    headers.forEach((header, index) => {
      const label = header.textContent?.trim() || `Column ${index + 1}`;
      header.setAttribute('scope', 'col'); header.setAttribute('aria-sort', 'none');
      const sort = document.createElement('button'); sort.type = 'button'; sort.className = 'table-sort';
      sort.setAttribute('aria-label', `Sort by ${label}`);
      sort.append(...Array.from(header.childNodes)); header.append(sort);
      sort.addEventListener('click', () => {
        const ascending = header.getAttribute('aria-sort') !== 'ascending';
        headers.forEach(cell => cell.setAttribute('aria-sort', 'none'));
        header.setAttribute('aria-sort', ascending ? 'ascending' : 'descending');
        for (const body of table.tBodies) {
          const rows = Array.from(body.rows).map((row, order) => ({ row, order }));
          rows.sort((a, b) => (ascending ? 1 : -1) * compare.compare(a.row.cells[index]?.textContent?.trim() ?? '', b.row.cells[index]?.textContent?.trim() ?? '') || a.order - b.order);
          body.append(...rows.map(item => item.row));
        }
        changed();
      });
      const handle = document.createElement('span'); handle.className = 'table-resize'; handle.tabIndex = 0;
      handle.setAttribute('role', 'separator'); handle.setAttribute('aria-orientation', 'vertical'); handle.setAttribute('aria-label', `Resize ${label} column`);
      handle.setAttribute('aria-valuemin', '60'); handle.setAttribute('aria-valuenow', '60');
      handle.addEventListener('focus', () => handle.setAttribute('aria-valuenow', String(Math.round(header.getBoundingClientRect().width))));
      const resize = (width: number) => {
        const widths = headers.map(cell => cell.getBoundingClientRect().width);
        widths[index] = Math.max(60, width);
        Array.from(columns.children).forEach((col, i) => (col as HTMLElement).style.width = widths[i] + 'px');
        table.style.width = widths.reduce((sum, value) => sum + value, 0) + 'px';
        handle.setAttribute('aria-valuenow', String(Math.round(widths[index]))); changed();
      };
      handle.addEventListener('pointerdown', event => {
        event.preventDefault(); event.stopPropagation();
        const start = event.clientX, width = header.getBoundingClientRect().width;
        handle.setPointerCapture(event.pointerId);
        const move = (event: PointerEvent) => resize(width + event.clientX - start);
        const stop = () => { handle.removeEventListener('pointermove', move); handle.removeEventListener('lostpointercapture', stop); };
        handle.addEventListener('pointermove', move); handle.addEventListener('lostpointercapture', stop);
      });
      handle.addEventListener('keydown', event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault(); resize(header.getBoundingClientRect().width + (event.key === 'ArrowRight' ? 20 : -20));
      });
      header.append(handle);
    });
  }
}
