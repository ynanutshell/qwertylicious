(() => {
  const MAX_ITEMS = 0; // set to 0 to disable max-item check (the tabs are measured instead)

  function backButton() {
    const button = document.querySelector('a:has(.bi-chevron-left:not(.button))');
    button?.classList.add('button', 'icon');
  }

  // overflows returns true when the source's natural width is wider than the room its parent leaves for it
  function overflows(source, parent, existing) {
    const style = source.style;
    const saved = [style.display, style.width, style.whiteSpace, style.position, style.visibility];
    style.display = 'block';
    style.position = 'absolute';
    style.visibility = 'hidden';
    style.width = 'max-content';
    style.whiteSpace = 'nowrap';
    const natural = source.getBoundingClientRect().width;
    [style.display, style.width, style.whiteSpace, style.position, style.visibility] = saved;

    const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };

    const pcs = getComputedStyle(parent);
    const isFlexOrGrid = /flex|grid/.test(pcs.display);
    const gap = isFlexOrGrid
      ? num(pcs.columnGap !== 'normal' ? pcs.columnGap : pcs.gap)
      : 0;

    const visible = [...parent.children].filter(el => {
      if (el === source || el === existing) return false;
      if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') return false;
      const cs = getComputedStyle(el);
      if (cs.position === 'absolute' || cs.position === 'fixed') return false;
      return true;
    });

    const used = visible.reduce((sum, el) => {
      const cs = getComputedStyle(el);
      return sum + el.getBoundingClientRect().width
                + num(cs.marginLeft) + num(cs.marginRight);
    }, 0) + Math.max(0, visible.length) * gap;   // gap between source and each sibling

    const avail = parent.clientWidth - num(pcs.paddingLeft) - num(pcs.paddingRight);
    return natural > avail - used;
  }

  function transformDropdown(source, itemSelector, maxItems = MAX_ITEMS) {
    if (!source) return;

    const parent = source.parentElement;
    const existing = [...parent.children].find(el =>
      el.matches('.dropdown[data-auto]') && el.nextElementSibling === source
    );
    const all = [...source.querySelectorAll(itemSelector)];

    // Pull out back-links and turn them into icon buttons
    const extracted = all.filter(el => {
      const isBack = el.querySelector('.bi-chevron-left') || el.textContent.trim().startsWith('←');
      if (!isBack) return false;
      el.classList.add('button', 'icon');
      el.innerHTML = '<i class="bi bi-chevron-left"></i>';
      parent.insertBefore(el, source);
      return true;
    });

    const items = all.filter(el => !extracted.includes(el));
    const shouldTransform = maxItems > 0 && items.length > maxItems || overflows(source, parent, existing);

    if (!shouldTransform) {
      existing?.remove();
      source.style.display = '';
      extracted.forEach(el => source.appendChild(el));
      return;
    }

    if (existing) return;

    const active = items.find(el =>
      el.getAttribute('aria-selected') === 'true' ||
      el.classList.contains('selected') ||
      el.classList.contains('bold')
    );

    if (!active) {
      extracted.forEach(el => source.appendChild(el));
      return;
    }

    const side = parent.firstElementChild.style.display !== 'none' ? 'left'
              : parent.lastElementChild.style.display !== 'none' ? 'right'
              : 'center';

    const btn = Object.assign(document.createElement('a'), {
      className: 'button',
      innerHTML: `<span class="label">${active.textContent.trim()}</span> <i class="bi bi-chevron-down text-sm"></i>`,
    });

    const content = Object.assign(document.createElement('div'), {
      className: `dropdown-content ${side}`,
    });

    for (const item of items) {
      const clone = item.cloneNode(true);
      // RULE: a clone is not a tab, so lookups of the selected tab find only the hidden original
      clone.removeAttribute('id');
      clone.removeAttribute('role');
      clone.removeAttribute('aria-selected');
      clone.classList.remove('tab');
      clone.classList.add('dropdown-item');
      if (item === active) clone.classList.add('selected');
      content.append(clone);
    }

    const dd = document.createElement('div');
    dd.className = `dropdown ${side}`;
    dd.dataset.auto = '';
    dd.append(btn, content);

    source.style.display = 'none';
    parent.insertBefore(dd, source);
  }

  function apply() {
    backButton();
    transformDropdown(document.querySelector('#menu-bar .left'), 'a');
    transformDropdown(document.querySelector('.pills'), 'a');
    transformDropdown(document.querySelector('.tabs'), 'a');
    transformDropdown(document.querySelector('[role="tablist"]'), 'a');
  }

  let frame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(apply);
  });

  document.addEventListener('DOMContentLoaded', apply);
  document.body.addEventListener('htmx:afterSwap', apply);
})();