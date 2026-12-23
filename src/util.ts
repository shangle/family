import data from './generated/data.json';

export const D: any = data;
export const P: Record<string, any> = D.persons;
export const F: Record<string, any> = D.families;
export const base: string = import.meta.env.BASE_URL;
export const url = (p = '') => base + p.replace(/^\//, '');

export const esc = (s: any) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as any)[c]);

export const BADGES: Record<string, { label: string; cls: string; tip: string }> = {
  verified: { label: 'Verified', cls: 'b-ver', tip: 'Backed by primary records, DAR/vital records, passenger lists, or gravestone/census records.' },
  strong: { label: 'Strong Lead', cls: 'b-strong', tip: 'Corroborated across multiple public trees (FamilySearch/WikiTree) pending a direct primary-document check.' },
  unverified: { label: 'Unverified / Brick Wall', cls: 'b-unv', tip: 'Open research lead, missing parents, or conflicting evidence.' },
  disproved: { label: 'Disproved', cls: 'b-dis', tip: 'A commonly circulated claim that has been explicitly debunked.' },
};
export const badge = (b: string) => {
  const x = BADGES[b] || BADGES.unverified;
  return `<span class="badge ${x.cls}" title="${esc(x.tip)}">${x.label}</span>`;
};

export const dtext = (e: any) => e?.date?.text || '';
export const yr = (e: any) => e?.date?.y;
export const life = (p: any) => {
  if (p.living) return 'living: details withheld';
  const b = yr(p.birth), d = yr(p.death);
  return b || d ? `${b ?? '?'} – ${d ?? ''}` : '';
};
export const shortPlace = (s: string) => (s || '').replace(/, USA$/, '').replace(/, (New York Colony|Connecticut Colony|British Colonial America)$/, '');

export const plink = (id: string, label?: string) => {
  const p = P[id];
  if (!p) return '';
  if (p.living) return `<span class="living" title="Living person: withheld from the public site">${esc(p.name)}</span>`;
  return `<a class="xref" data-pid="${id}" href="${url('person/' + id)}">${esc(label || p.name)}</a>`;
};

export const goodFams = (ids: string[]) => ids.map((i) => F[i]).filter((f) => f && f.badge !== 'disproved');
export const parentsOf = (id: string): string[] => {
  const f = goodFams(P[id]?.famc || [])[0];
  return f ? [f.husb, f.wife].filter((x) => x && P[x]) : [];
};

export const dayOfYear = (d: Date) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5);
export const mmdd = (d: Date) => String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const store = {
  get<T>(k: string, d: T): T { try { return JSON.parse(localStorage.getItem('fam.' + k) || 'null') ?? d; } catch { return d; } },
  set(k: string, v: any) { try { localStorage.setItem('fam.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

export const issueUrl = (title: string, body = '') =>
  `https://github.com/${D.meta.repo}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;

export interface Page { title: string; html: string; mount?: (el: HTMLElement) => void | (() => void); }
export const crumbs = (...c: [string, string?][]) =>
  `<nav class="crumbs noprint" aria-label="Breadcrumb">${[['Home', ''], ...c].map(([t, h]) => (h !== undefined ? `<a href="${url(h)}">${esc(t)}</a>` : `<span>${esc(t)}</span>`)).join(' <i>›</i> ')}</nav>`;

export const ERAS: [string, number, number][] = [['Colonial', 0, 1774], ['Revolutionary', 1775, 1815], ['Frontier', 1816, 1899], ['20th Century', 1900, 3000]];
export const eraOf = (y: number) => ERAS.find((e) => y >= e[1] && y <= e[2])![0];
