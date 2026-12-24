// Turns a <select> into a button and a list styled like the blog's sort menu. The select stays in the page, hidden,
// and still holds the value. Returns sync(), to call after the value is changed from code.
export function createMenu(select) {
  const wrap = select.parentElement;
  const button = document.createElement('button');
  const menu = document.createElement('div');
  const name = select.closest('label').firstChild.textContent.trim();
  const id = `menu-${select.name}`;
  const items = [];
  let active = 0;
  let typed = '';
  let timer;

  const add = (parent, option) => {
    const item = document.createElement('div');
    item.className = 'sort-option-btn';
    item.id = `${id}-${items.length}`;
    item.setAttribute('role', 'option');
    item.textContent = option.text;
    item.addEventListener('click', () => choose(items.indexOf(item)));
    parent.append(item);
    items.push(item);
  };
  for (const child of select.children) {
    if (child.tagName !== 'OPTGROUP') { add(menu, child); continue; }
    const group = document.createElement('div');
    const heading = document.createElement('div');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', child.label);
    heading.className = 'travel-menu-head';
    heading.setAttribute('aria-hidden', 'true');
    heading.textContent = child.label;
    group.append(heading);
    [...child.children].forEach((option) => add(group, option));
    menu.append(group);
  }

  menu.id = id;
  menu.className = 'dropdown-card-base travel-menu';
  menu.setAttribute('role', 'listbox');
  menu.setAttribute('aria-label', name);
  button.type = 'button';
  button.className = 'travel-tool';
  for (const [key, value] of Object.entries({ role: 'combobox', 'aria-label': name, 'aria-haspopup': 'listbox', 'aria-controls': id, 'aria-expanded': 'false' })) button.setAttribute(key, value);
  select.hidden = true;
  select.before(button, menu);

  const isOpen = () => menu.classList.contains('open');
  function setOpen(open) {
    menu.classList.toggle('open', open);
    wrap.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
    if (open) { button.focus(); move(select.selectedIndex); } else button.removeAttribute('aria-activedescendant');
  }
  function move(to) {
    active = Math.max(0, Math.min(items.length - 1, to));
    items.forEach((item, i) => item.classList.toggle('is-current', i === active));
    button.setAttribute('aria-activedescendant', items[active].id);
    // Scroll the list only, never the page
    const item = items[active].getBoundingClientRect();
    const box = menu.getBoundingClientRect();
    if (item.top < box.top + 8) menu.scrollTop -= box.top + 8 - item.top;
    if (item.bottom > box.bottom - 8) menu.scrollTop += item.bottom - box.bottom + 8;
  }
  function sync() {
    button.textContent = select.selectedOptions[0].text;
    items.forEach((item, i) => {
      item.classList.toggle('active', i === select.selectedIndex);
      item.setAttribute('aria-selected', String(i === select.selectedIndex));
    });
  }
  function choose(index) {
    setOpen(false);
    if (index === select.selectedIndex) return;
    select.selectedIndex = index;
    sync();
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  button.addEventListener('click', () => { menu.classList.remove('by-key'); setOpen(!isOpen()); });
  button.addEventListener('blur', () => setOpen(false));
  menu.addEventListener('mousedown', (e) => e.preventDefault()); // keeps the focus on the button
  menu.addEventListener('click', (e) => e.preventDefault()); // or the label around it would click the button again
  document.addEventListener('pointerdown', (e) => { if (isOpen() && !wrap.contains(e.target)) setOpen(false); });
  button.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.key === 'Tab') return;
    const letter = e.key.length === 1 && (e.key !== ' ' || typed);
    const steps = { ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: items.length - 1, PageDown: active + 8, PageUp: active - 8 };
    if (e.key === 'Escape') { if (!isOpen()) return; setOpen(false); }
    else if (letter) {
      if (!isOpen()) setOpen(true);
      clearTimeout(timer);
      typed += e.key.toLowerCase();
      timer = setTimeout(() => { typed = ''; }, 600);
      const found = items.findIndex((item) => item.textContent.toLowerCase().startsWith(typed));
      if (found >= 0) move(found);
    } else if (e.key === 'Enter' || e.key === ' ') { if (isOpen()) choose(active); else setOpen(true); }
    else if (e.key in steps) { if (isOpen()) move(steps[e.key]); else setOpen(true); }
    else return;
    menu.classList.add('by-key');
    e.preventDefault();
  });
  sync();
  return sync;
}
