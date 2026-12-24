// Sort buttons on /travel/collections/countries/. The page arrives with visited countries first and works without this.
const box = document.querySelector('[data-groups]');
const sort = document.querySelector('[data-sort]');
const nameOf = (li) => li.querySelector('span').textContent;
const flags = [...box.querySelectorAll('li')].sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'en'));
// Territories keep a group of their own in every order, because they are not part of the country count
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
    const name = 'territory' in li.dataset ? 'Territories' : groupOf[button.dataset.by](li);
    groups.set(name, [...(groups.get(name) ?? []), li]);
  }
  // Territories come last in every order. Under "Visited", the visited ones lead their group.
  const got = (li) => li.classList.contains('is-visited');
  if (button.dataset.by === 'visited') groups.get('Territories')?.sort((a, b) => got(b) - got(a));
  const rank = (name) => ['Visited', 'Not yet', 'Territories'].indexOf(name) + (name === 'Territories' ? 9 : 0);
  const names = [...groups.keys()].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  box.replaceChildren(...names.flatMap((name) => {
    const list = document.createElement('ul');
    list.className = 'travel-flag-grid';
    list.append(...groups.get(name));
    if (!name) return [list];
    const heading = document.createElement('h2');
    heading.className = 'travel-subhead';
    if (name === 'Territories') heading.id = 'territories';
    const all = groups.get(name).length;
    const partial = button.dataset.by === 'region' || name === 'Territories';
    heading.textContent = `${name} (${partial ? `${groups.get(name).filter(got).length} of ` : ''}${all})`;
    return [heading, list];
  }));
});
sort.hidden = false;
