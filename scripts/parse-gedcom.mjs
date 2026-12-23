// GEDCOM + curated enrichment -> src/generated/data.json
// Living people are minimized HERE, at build time. Nothing private ever reaches dist/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const readJson = (f) => JSON.parse(rd(f).replace(/^\uFEFF/, ''));
const SHOW_LIVING = String(process.env.PUBLIC_SHOW_LIVING_NAMES || 'false').toLowerCase() === 'true';
const GED = process.env.GEDCOM_FILE || 'data/shangle_family_tree.ged';

// ---------- GEDCOM parse ----------
const recs = [];
const stack = [];
for (const raw of rd(GED).replace(/^\uFEFF/, '').split(/\r?\n/)) {
  const m = raw.match(/^\s*(\d+)\s+(?:(@[^@]+@)\s+)?(\w+)(?:\s(.*))?$/);
  if (!m) continue;
  const lvl = +m[1];
  const node = { tag: m[3], val: (m[4] || '').trim(), xref: m[2], kids: [] };
  if (node.tag === 'CONC' || node.tag === 'CONT') {
    const p = stack[lvl - 1];
    if (p) p.val = (p.val + (node.tag === 'CONT' ? '\n' : ' ') + node.val).replace(/ +/g, ' ');
    continue;
  }
  stack.length = lvl;
  stack[lvl] = node;
  if (lvl === 0) recs.push(node); else stack[lvl - 1].kids.push(node);
}
const kid = (n, t) => n.kids.find((k) => k.tag === t);
const kids = (n, t) => n.kids.filter((k) => k.tag === t);
const id = (x) => x.replace(/@/g, '');

const MON = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const MONN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function pdate(s) {
  if (!s || /REDACTED/i.test(s)) return null;
  const m = s.toUpperCase().match(/^(?:(ABT|AFT|BEF)\s+)?(?:(\d{1,2})\s+)?(?:(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\s+)?(\d{4})$/);
  if (!m) return { text: s };
  const q = m[1] || '', d = m[2] ? +m[2] : 0, mo = m[3] ? MON.indexOf(m[3]) + 1 : 0, y = +m[4];
  const body = [d || '', mo ? MONN[mo - 1] : '', y].filter(Boolean).join(' ');
  const text = { ABT: 'abt. ', AFT: 'after ', BEF: 'before ' }[q] || '';
  return { y, m: mo, d, q, text: text + body };
}
const ev = (n, t) => {
  const e = kid(n, t);
  if (!e) return null;
  const date = pdate(kid(e, 'DATE')?.val);
  const place = kid(e, 'PLAC')?.val || '';
  return date || place ? { date, place } : null;
};
const evFromEnrich = (e) => e && { date: e.date ? pdate(e.date) : null, place: e.place || '' };

// ---------- load ----------
const enrich = readJson('data/research-enrichment.json');
const atlas = readJson('data/atlas.json');
const trivia = readJson('data/trivia.json');
const timeline = readJson('data/timeline.json');
const scrubFile = path.join(root, 'data/scrub.local.txt');
const scrub = fs.existsSync(scrubFile) ? rd('data/scrub.local.txt').split(/\r?\n/).filter(Boolean) : [];

const persons = {};
const families = {};
const sources = {};
for (const r of recs) {
  if (r.tag === 'INDI') {
    const nm = kid(r, 'NAME')?.val || 'Unknown /Unknown/';
    const nn = nm.match(/^(.*?)\s*\/(.*)\/\s*$/);
    const given = (nn ? nn[1] : nm).trim(), surname = (nn ? nn[2] : '').trim();
    const note = kid(r, 'NOTE')?.val || '';
    const birth = ev(r, 'BIRT'), death = ev(r, 'DEAT');
    const rawBirth = kid(kid(r, 'BIRT') || { kids: [] }, 'DATE')?.val || '';
    const by = birth?.date?.y;
    const living = given === 'Living' || /^living\b/i.test(note) || /REDACTED/i.test(rawBirth) || (!death && by && by >= 1925);
    persons[id(r.xref)] = {
      id: id(r.xref), given, surname, sex: kid(r, 'SEX')?.val || 'U', title: kid(r, 'TITL')?.val || '',
      birth, death, note, living, famc: [], fams: [],
      sources: kids(r, 'SOUR').map((s) => id(s.val)),
      _famc: kids(r, 'FAMC').map((s) => id(s.val)), _fams: kids(r, 'FAMS').map((s) => id(s.val)),
      aliases: [],
    };
  } else if (r.tag === 'FAM') {
    families[id(r.xref)] = {
      id: id(r.xref), husb: kid(r, 'HUSB') ? id(kid(r, 'HUSB').val) : null, wife: kid(r, 'WIFE') ? id(kid(r, 'WIFE').val) : null,
      chil: kids(r, 'CHIL').map((c) => id(c.val)), marriage: ev(r, 'MARR'),
      sources: kids(r, 'SOUR').map((s) => id(s.val)),
    };
  } else if (r.tag === 'SOUR') {
    const note = kid(r, 'NOTE')?.val || '';
    const urls = [...note.matchAll(/https?:\/\/[^\s)]+/g)].map((m) => m[0]);
    sources[id(r.xref)] = {
      id: id(r.xref), title: kid(r, 'TITL')?.val || '', author: kid(r, 'AUTH')?.val || '', publ: kid(r, 'PUBL')?.val || '',
      note: note.replace(/URLs?:\s*(https?:\/\/\S+\s*(and\s*)?)+/g, '').trim(), urls,
    };
  }
}

// ---------- merge curated layer ----------
for (const p of enrich.persons) {
  const nn = p.name.match(/^(.*?)\s*\/(.*)\/\s*$/);
  persons[p.id] = {
    id: p.id, given: nn[1], surname: nn[2], sex: p.sex || 'U', title: '', birth: evFromEnrich(p.birth), death: evFromEnrich(p.death),
    note: p.note || '', living: false, famc: [], fams: [], sources: [], _famc: [], _fams: [], aliases: [], badge: p.badge, curated: true,
  };
}
for (const f of enrich.families) {
  families[f.id] = { id: f.id, husb: f.husb || null, wife: f.wife || null, chil: f.chil, marriage: null, sources: [], badge: f.badge, note: f.note || '' };
}
for (const [pid, patch] of Object.entries(enrich.patches)) {
  const p = persons[pid];
  if (!p) throw new Error('patch for unknown person ' + pid);
  if (patch.birth) p.birth = { date: patch.birth.date ? pdate(patch.birth.date) : p.birth?.date || null, place: patch.birth.place ?? p.birth?.place ?? '' };
  if (patch.death) p.death = { date: patch.death.date ? pdate(patch.death.date) : p.death?.date || null, place: patch.death.place ?? p.death?.place ?? '' };
  if (patch.note) p.note = patch.note;
  if (patch.badge) p.badge = patch.badge;
}
for (const [pid, a] of Object.entries(enrich.aliases)) if (persons[pid]) persons[pid].aliases = a;
for (const f of Object.values(families)) {
  for (const x of [f.husb, f.wife]) if (x && persons[x] && !persons[x].fams.includes(f.id)) persons[x].fams.push(f.id);
  for (const c of f.chil) {
    if (!persons[c]) throw new Error(`family ${f.id} child ${c} missing`);
    if (!persons[c].famc.includes(f.id)) persons[c].famc.push(f.id);
  }
  f.badge = f.badge || (f.sources.length ? 'strong' : 'unverified');
}

// ---------- privacy: living people minimized ----------
const livingNames = Object.values(persons).filter((p) => p.living && p.given !== 'Living').map((p) => `${p.given} ${p.surname}`);
const scrubAll = (s) => { let t = s || ''; for (const n of [...livingNames, ...scrub]) t = t.split(n).join('a living relative'); return t; };
const clean = {};
for (const p of Object.values(persons)) {
  const raw = [p.given, p.surname].filter(Boolean).join(' ');
  const base = { id: p.id, sex: p.sex, living: p.living, famc: p.famc, fams: p.fams };
  if (p.living) {
    clean[p.id] = { ...base, surname: p.surname, name: SHOW_LIVING && p.given !== 'Living' ? raw : `Living ${p.surname}`.trim() };
    continue;
  }
  const name = [p.title, p.given.replace(/"/g, '“'), p.surname].filter(Boolean).join(' ').replace(/“([^“]*)“/g, '“$1”');
  const srcs = p.sources.filter((s) => sources[s]);
  clean[p.id] = {
    ...base, name: name.replace(/\s+/g, ' '), given: p.given, surname: p.surname, title: p.title,
    birth: p.birth, death: p.death, note: scrubAll(p.note), aliases: p.aliases, sources: srcs,
    badge: p.badge || (srcs.some((s) => s !== 'S14') ? 'strong' : p.curated ? 'strong' : 'unverified'),
    dossier: enrich.dossiers[p.id] || null,
  };
}
for (const s of Object.values(sources)) { s.title = scrubAll(s.title); s.note = scrubAll(s.note); }
const fams = {};
for (const f of Object.values(families)) fams[f.id] = { ...f, note: scrubAll(f.note || '') };

// ---------- On This Day index ----------
const otd = {};
const add = (y, m, d, kind, text, pid) => {
  if (!m || !d) return;
  const k = String(m).padStart(2, '0') + String(d).padStart(2, '0');
  const list = (otd[k] ||= []);
  if (!list.some((e) => e.text === text)) list.push({ y, kind, text, pid: pid || null });
};
for (const p of Object.values(clean)) {
  if (p.living) continue;
  const place = (x) => (x?.place ? ` in ${x.place.split(',').slice(0, 2).join(',')}` : '');
  const b = p.birth?.date, d = p.death?.date;
  if (b?.d && b?.m) add(b.y, b.m, b.d, 'birth', `${p.name} was born${place(p.birth)}.`, p.id);
  if (d?.d && d?.m) add(d.y, d.m, d.d, 'death', `${p.name} died${place(p.death)}.`, p.id);
}
for (const f of Object.values(fams)) {
  const dt = f.marriage?.date;
  if (dt?.d && dt?.m && f.husb && f.wife && !clean[f.husb]?.living && !clean[f.wife]?.living) {
    add(dt.y, dt.m, dt.d, 'marriage', `${clean[f.husb].name} married ${clean[f.wife].name}.`, f.husb);
  }
}
for (const e of [...enrich.events, ...timeline.events]) if (e.m) add(e.y, e.m, e.d, e.kind || (e.world ? 'world' : 'event'), e.title + (e.text ? ': ' + e.text : '.'), e.person);
for (const k of Object.keys(otd)) otd[k].sort((a, b) => a.y - b.y);

// ---------- featured + sources page ----------
const featured = Object.keys(enrich.dossiers).filter((k) => enrich.dossiers[k].featured);
const extSources = {};
for (const [pid, d] of Object.entries(enrich.dossiers)) for (const s of d.sources || []) (extSources[s.url] ||= { ...s, persons: [] }).persons.push(pid);

// ---------- referential checks ----------
for (const b of enrich.bounties) if (!clean[b.person]) throw new Error('bounty person missing ' + b.person);
for (const r of atlas.routes) for (const s of r.steps) if (s.person && !clean[s.person]) throw new Error('atlas person missing ' + s.person);
for (const q of trivia.questions) if (q.person && !clean[q.person]) throw new Error('trivia person missing ' + q.person);

const out = {
  meta: { showLiving: SHOW_LIVING, built: new Date().toISOString().slice(0, 10), repo: process.env.REPO || 'shangle/family', people: Object.values(clean).filter((p) => !p.living).length, livingWithheld: Object.values(clean).filter((p) => p.living).length },
  persons: clean, families: fams, sources, extSources: Object.values(extSources), bounties: enrich.bounties,
  otd, featured, atlas: atlas.routes, trivia: trivia.questions, timeline: timeline.events,
};
fs.mkdirSync(path.join(root, 'src/generated'), { recursive: true });
fs.writeFileSync(path.join(root, 'src/generated/data.json'), JSON.stringify(out));
console.log(`parse-gedcom: ${out.meta.people} public people, ${out.meta.livingWithheld} living withheld, ${Object.keys(otd).length} OTD days, ${featured.length} featured`);
