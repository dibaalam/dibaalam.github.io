// Sort buttons on /travel/collections/countries/. The page arrives with visited countries first and works without this.
const box = document.querySelector('[data-groups]');
const sort = document.querySelector('[data-sort]');
const nameOf = (li) => li.querySelector('span').textContent;
const flags = [...box.querySelectorAll('li')].sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'en'));
const groupOf = {
  name: () => '',
  region: (li) => li.dataset.continent,
  visited: (li) => (li.classList.contains('is-visited') ? 'Visited' : 'Not yet')
};

sort.addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  sort.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
  const groups = new Map();
  for (const li of flags) {
    const name = groupOf[button.dataset.by](li);
    groups.set(name, [...(groups.get(name) ?? []), li]);
  }
  const names = [...groups.keys()].sort((a, b) => (a === 'Visited' ? -1 : b === 'Visited' ? 1 : a.localeCompare(b)));
  box.replaceChildren(...names.flatMap((name) => {
    const list = document.createElement('ul');
    list.className = 'travel-flag-grid';
    list.append(...groups.get(name));
    if (!name) return [list];
    const heading = document.createElement('h2');
    heading.className = 'travel-subhead';
    const got = groups.get(name).filter((li) => li.classList.contains('is-visited')).length;
    heading.textContent = button.dataset.by === 'region' ? `${name} (${got} of ${groups.get(name).length})` : `${name} (${groups.get(name).length})`;
    return [heading, list];
  }));
});
sort.hidden = false;
