import MiniSearch from 'minisearch';
import './style.css';
import { D, P, base, url, esc, badge, life, Page } from './util';
import { home, person, dossiers, bounty, sources, notFound } from './pages';
import { tree } from './tree';
import { atlas } from './atlas';
import { timeline } from './timeline';
import { maze } from './maze';

const TABS: [string, string][] = [['Home', ''], ['Family Tree', 'tree/I4'], ['Migration Atlas', 'atlas'], ['Timeline', 'timeline'], ['Dossiers', 'dossiers'], ['MindMaze', 'maze'], ['Sources', 'sources']];

document.querySelector<HTMLElement>('#app')!.innerHTML = `
<a class="skip" href="#view">Skip to content</a>
<header class="masthead noprint">
  <div class="mast-top">
    <a class="brand" href="${url()}"><span class="seal">S</span><span><b>The Shangle Family Encyclopedia</b><small>Shangle · Brophy · Lundquist · Hodell</small></span></a>
    <div class="searchbox"><input id="q" type="search" placeholder="Find an ancestor, place, event, or story…" autocomplete="off" aria-label="Search"><div id="results" hidden></div></div>
    <button class="btn small alt" id="surprise">🎲 Surprise me</button>
    <button class="chip priv" id="priv" title="Privacy">🔒 Public View</button>
  </div>
  <nav class="tabs" aria-label="Sections">${TABS.map(([t, h]) => `<a data-tab="${h.split('/')[0]}" href="${url(h)}">${t}</a>`).join('')}</nav>
</header>
<main id="view" tabindex="-1"></main>
<footer class="foot-site noprint">Built from a GEDCOM export and a curated research layer. Living relatives are withheld at build time. <a href="${url('sources')}">Sources &amp; method</a> · <a href="https://github.com/${D.meta.repo}" target="_blank" rel="noopener">Repository</a> · Data built ${D.meta.built}</footer>
<div id="pop" class="pop-card" hidden></div>
<dialog id="privdlg"><h2>Public View</h2><p>This public site shows <b>no dates, places, notes, addresses, emails or phone numbers for living people</b>; they appear only as “Living Surname”. That minimization happens when the site is built, so the private data is never published in the page, the data bundle, or the repository.</p><p>A relatives-only “Family View” must be a separate private build; a hidden toggle in a public page can never protect private data.</p><form method="dialog"><button class="btn small">Close</button></form></dialog>`;

const view = document.querySelector<HTMLElement>('#view')!;
let cleanup: void | (() => void);

function route(): Page {
  const baseTrim = base.replace(/\/$/, '');
  const path = location.pathname === baseTrim ? '' : location.pathname.startsWith(base) ? location.pathname.slice(base.length) : location.pathname.replace(/^\//, '');
  const [name = '', ...args] = path.split('/').filter(Boolean);
  const q = new URLSearchParams(location.search);
  switch (name) {
    case '': return home(args, q);
    case 'person': return person(args);
    case 'tree': return tree(args);
    case 'atlas': return atlas();
    case 'timeline': return timeline();
    case 'dossiers': return dossiers(args, q);
    case 'maze': return maze();
    case 'sources': return sources();
    case 'bounty': return bounty();
    case 'search': return searchPage(q.get('q') || '');
    default: return notFound();
  }
}

function render(scroll = true) {
  if (typeof cleanup === 'function') cleanup();
  const pg = route();
  view.innerHTML = pg.html;
  document.title = `${pg.title} · Shangle Family Encyclopedia`;
  cleanup = pg.mount?.(view);
  const baseTrim = base.replace(/\/$/, '');
  const relPath = location.pathname === baseTrim ? '' : location.pathname.startsWith(base) ? location.pathname.slice(base.length) : location.pathname.replace(/^\//, '');
  const tab = relPath.split('/')[0] || '';
  document.querySelectorAll<HTMLElement>('.tabs a').forEach((a) => a.classList.toggle('on', a.dataset.tab === tab || (tab === 'person' && a.dataset.tab === 'dossiers') || (tab === 'bounty' && a.dataset.tab === 'sources')));
  if (scroll) window.scrollTo(0, 0);
}
function go(href: string) { history.pushState({}, '', href); render(); }

document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest('a') as HTMLAnchorElement | null;
  if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey || a.origin !== location.origin || !a.pathname.startsWith(base) || a.hasAttribute('download')) return;
  e.preventDefault();
  hidePop(); results.hidden = true;
  go(a.pathname + a.search + a.hash);
});
window.addEventListener('popstate', () => render());

// ---------- search ----------
const docs: any[] = [];
for (const p of Object.values(P) as any[]) if (!p.living) docs.push({ id: 'p:' + p.id, type: 'Ancestor', title: p.name, text: [p.aliases?.join(' '), p.note, p.birth?.place, p.death?.place, p.dossier?.headline, p.dossier?.story?.join(' ')].filter(Boolean).join(' '), href: 'person/' + p.id, sub: life(p) });
const places = new Set<string>();
for (const r of D.atlas) for (const s of r.steps) places.add(s.name);
[...places].forEach((n, i) => docs.push({ id: 'pl:' + i, type: 'Place', title: n, text: '', href: 'atlas', sub: 'Migration Atlas' }));
D.timeline.forEach((e: any, i: number) => docs.push({ id: 'e:' + i, type: 'Event', title: e.title, text: e.line + ' ' + e.cat, href: 'timeline', sub: String(e.y) }));
D.bounties.forEach((b: any, i: number) => docs.push({ id: 'b:' + i, type: 'Mystery', title: b.title, text: b.text, href: 'bounty', sub: 'Bounty Board' }));
const mini = new MiniSearch({ fields: ['title', 'text'], storeFields: ['title', 'type', 'href', 'sub'], searchOptions: { prefix: true, fuzzy: 0.2, boost: { title: 3 } } });
mini.addAll(docs);

const input = document.querySelector<HTMLInputElement>('#q')!, results = document.querySelector<HTMLElement>('#results')!;
input.addEventListener('input', () => {
  const v = input.value.trim();
  if (v.length < 2) { results.hidden = true; return; }
  const hits = mini.search(v).slice(0, 8);
  results.innerHTML = hits.map((h: any) => `<a href="${url(h.href)}"><b>${esc(h.title)}</b><span>${esc(h.type)} · ${esc(h.sub)}</span></a>`).join('') + `<a href="${url('search?q=' + encodeURIComponent(v))}" class="all">See all results</a>`;
  results.hidden = false;
});
input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && input.value.trim()) { results.hidden = true; go(url('search?q=' + encodeURIComponent(input.value.trim()))); } });
document.addEventListener('click', (e) => { if (!(e.target as Element).closest('.searchbox')) results.hidden = true; });
function searchPage(q: string): Page {
  const hits = q ? mini.search(q).slice(0, 60) : [];
  return { title: 'Search', html: `<h1>Search results for “${esc(q)}”</h1>${hits.length ? `<div class="cards">${hits.map((h: any) => `<a class="card" href="${url(h.href)}"><b>${esc(h.title)}</b><span class="muted">${esc(h.type)} · ${esc(h.sub)}</span></a>`).join('')}</div>` : '<p class="muted">Nothing found. Try a surname, a place, or a year.</p>'}` };
}

// ---------- surprise, privacy, popover ----------
document.querySelector('#surprise')!.addEventListener('click', () => {
  const pool = (Object.values(P) as any[]).filter((p) => !p.living && (p.dossier || p.note));
  go(url('person/' + pool[Math.floor(Math.random() * pool.length)].id));
});
document.querySelector('#priv')!.addEventListener('click', () => (document.querySelector('#privdlg') as HTMLDialogElement).showModal());

const pop = document.querySelector<HTMLElement>('#pop')!;
function hidePop() { pop.hidden = true; }
document.addEventListener('mouseover', (e) => {
  const a = (e.target as Element).closest('a[data-pid]') as HTMLElement | null;
  if (!a) return;
  const p = P[a.dataset.pid!];
  if (!p || p.living) return;
  pop.innerHTML = `<b>${esc(p.name)}</b><div class="muted tn">${esc(life(p))}</div>${badge(p.badge)}<p>${esc((p.dossier?.headline || p.note || '').slice(0, 140))}</p>`;
  const r = a.getBoundingClientRect();
  pop.hidden = false;
  pop.style.left = Math.max(8, Math.min(r.left, innerWidth - 300)) + 'px';
  pop.style.top = (r.bottom + 6 > innerHeight - 130 ? r.top - pop.offsetHeight - 6 : r.bottom + 6) + 'px';
});
document.addEventListener('mouseout', (e) => { if ((e.target as Element).closest?.('a[data-pid]')) hidePop(); });

render(false);
