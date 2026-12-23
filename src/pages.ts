import { D, P, F, esc, url, badge, BADGES, plink, life, dtext, shortPlace, crumbs, dayOfYear, mmdd, iso, store, issueUrl, Page } from './util';

const kindIcon: Record<string, string> = { birth: '✦', death: '✝', marriage: '⚭', arrival: '⚓', event: '✎', world: '🌍' };

const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let linkCache: { re: RegExp; map: Map<string, string> } | null = null;
function linkify(text: string, selfId: string): string {
  if (!linkCache) {
    const map = new Map<string, string>();
    const candidates = (Object.values(P) as any[])
      .filter((p) => !p.living && p.name && !/\bUnknown\b/i.test(p.name) && p.name.length >= 6)
      .sort((a, b) => (b.dossier ? 1 : 0) - (a.dossier ? 1 : 0) || b.name.length - a.name.length);
    for (const p of candidates) {
      const key = esc(p.name);
      if (!map.has(key)) map.set(key, p.id);
    }
    const keys = [...map.keys()].sort((a, b) => b.length - a.length);
    linkCache = { re: new RegExp(`(?<![A-Za-z0-9])(${keys.map(escRe).join('|')})(?![A-Za-z0-9])`, 'g'), map };
  }
  const safe = esc(text);
  if (!linkCache.map.size) return safe;
  return safe.replace(linkCache.re, (m) => {
    const pid = linkCache!.map.get(m);
    if (!pid || pid === selfId) return m;
    return `<a class="xref" data-pid="${pid}" href="${url('person/' + pid)}">${m}</a>`;
  });
}

function pcard(id: string, extra = '') {
  const p = P[id];
  return `<a class="card xref" data-pid="${id}" href="${url('person/' + id)}"><b>${esc(p.name)}</b><span class="muted">${life(p)}</span>${badge(p.badge)}${extra}</a>`;
}

export function home(_a: string[], q: URLSearchParams): Page {
  const d = q.get('d') ? new Date(q.get('d') + 'T12:00:00') : new Date();
  const isToday = !q.get('d');
  const key = mmdd(d);
  const fid = D.featured[dayOfYear(d) % D.featured.length];
  const fp = P[fid], dos = fp.dossier;
  let otd: any[] = D.otd[key] || [];
  let otdTitle = `On this day in family history · ${d.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}`;
  let fallback = '';
  if (!otd.length) {
    const mm = key.slice(0, 2);
    const month = Object.keys(D.otd).filter((k) => k.startsWith(mm)).sort().flatMap((k) => D.otd[k].map((e: any) => ({ ...e, day: +k.slice(2) })));
    if (month.length) {
      otdTitle = `This month in family history · ${d.toLocaleDateString(undefined, { month: 'long' })}`;
      otd = month;
    } else {
      const t = D.trivia[dayOfYear(d) % D.trivia.length];
      fallback = `<p class="spot"><b>Daily spotlight:</b> ${esc(t.q)}<br><span class="muted">${esc(t.why)}</span> ${t.person ? plink(t.person) : ''}</p>`;
      otdTitle = 'Family trivia spotlight';
    }
  }
  const bm: string[] = store.get('bm', []);
  const recent: string[] = store.get('recent', []);
  const list = otd.map((e: any) => `<li><span class="yr">${e.y}</span><span class="ic">${kindIcon[e.kind] || '•'}</span><span>${e.day ? `<em>${new Date(2001, +key.slice(0, 2) - 1, e.day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}: </em>` : ''}${esc(e.text)} ${e.pid && P[e.pid] && !P[e.pid].living ? plink(e.pid, 'Read more') : ''}</span></li>`).join('');
  return {
    title: 'Home',
    html: `
<section class="hero">
  <div><p class="kicker">The Shangle · Brophy · Lundquist · Hodell family encyclopedia</p>
  <h1>Four hundred years of family, one page at a time.</h1>
  <p class="lede">From Hatfield Broad Oak and Edenkoben to the Rogue River at Sparta, Michigan. Explore ancestors, follow migrations, scrub through time, and test yourself in MindMaze.</p>
  <p class="cta"><a class="btn" href="${url('tree/I4')}">Open the family tree</a> <a class="btn alt" href="${url('atlas')}">Migration atlas</a> <a class="btn alt" href="${url('maze')}">Play MindMaze</a></p></div>
  <aside class="stats"><b>${D.meta.people}</b><span>ancestors &amp; relatives</span><b>${D.atlas.length}</b><span>migration routes</span><b>${D.bounties.length}</b><span>open mysteries</span></aside>
</section>
<div class="daybar noprint"><label>Browse another day <input type="date" id="day" value="${iso(d)}"></label>${isToday ? '' : `<a class="btn small alt" href="${url()}">Back to today</a>`}</div>
<div class="two">
  <article class="sheet feature">
    <p class="kicker">Featured story of the day</p>
    <h2><a href="${url('person/' + fid)}">${esc(fp.name)}</a></h2>
    <p class="deck">${esc(dos?.headline || '')} ${badge(fp.badge)}</p>
    <p>${esc(dos?.story?.[0] || '')}</p>
    <p><a class="more" href="${url('person/' + fid)}">Read the full dossier →</a></p>
  </article>
  <article class="sheet otd">
    <p class="kicker">${esc(otdTitle)}</p>
    ${list ? `<ul class="otdlist">${list}</ul>` : ''}${fallback}
  </article>
</div>
<section class="sheet"><h2>Explore the collection</h2><div class="tiles">
  <a class="tile" href="${url('tree/I4')}"><b>Family Tree</b><span>Pan and zoom the pedigree; switch root; expand or collapse branches.</span></a>
  <a class="tile" href="${url('atlas')}"><b>Migration Atlas</b><span>Animated journeys, 1585 to 1944, solid when documented and dashed when inferred.</span></a>
  <a class="tile" href="${url('timeline')}"><b>Timeline</b><span>Family milestones beside world history; filter by line, era, or category.</span></a>
  <a class="tile" href="${url('dossiers')}"><b>Dossiers</b><span>Ancestor profiles with verification badges and citations.</span></a>
  <a class="tile" href="${url('maze')}"><b>MindMaze</b><span>${D.trivia.length} family trivia questions. Scores kept on your device.</span></a>
  <a class="tile" href="${url('bounty')}"><b>Brick Wall Bounty Board</b><span>Open mysteries a relative could help solve.</span></a>
</div></section>
${bm.length || recent.length ? `<section class="sheet"><h2>Your shelf</h2>${bm.length ? `<h3>Bookmarks</h3><div class="cards">${bm.filter((i) => P[i]).map((i) => pcard(i)).join('')}</div>` : ''}${recent.length ? `<h3>Recently read</h3><div class="cards">${recent.filter((i) => P[i]).map((i) => pcard(i)).join('')}</div>` : ''}</section>` : ''}
<section class="sheet legend"><h2>How to read the badges</h2>${Object.keys(BADGES).map((k) => `<p>${badge(k)} ${esc(BADGES[k].tip)}</p>`).join('')}</section>`,
    mount: (el) => {
      el.querySelector<HTMLInputElement>('#day')?.addEventListener('change', (e) => {
        const v = (e.target as HTMLInputElement).value;
        if (v) { history.pushState({}, '', url('?d=' + v)); window.dispatchEvent(new PopStateEvent('popstate')); }
      });
    },
  };
}

function famBlock(id: string) {
  const p = P[id];
  const parents = (p.famc || []).map((fid: string) => F[fid]).filter(Boolean);
  const out: string[] = [];
  for (const f of parents) {
    const dis = f.badge === 'disproved';
    out.push(`<div class="famrow ${dis ? 'dis' : ''}"><h4>${dis ? 'Claimed parents (disproved)' : 'Parents'} ${badge(f.badge)}</h4>
      <p class="${dis ? 'strike' : ''}">${[f.husb, f.wife].filter(Boolean).map((x) => plink(x)).join(' &amp; ')}</p>${f.note ? `<p class="muted">${esc(f.note)}</p>` : ''}</div>`);
  }
  const spouseFams = (p.fams || []).map((fid: string) => F[fid]).filter(Boolean);
  if (spouseFams.length) {
    const multi = spouseFams.length > 1;
    out.push(`<div class="famrow"><h4>${multi ? 'Marriages (remarriage on record)' : 'Marriage'}</h4>${spouseFams.map((f: any, i: number) => {
      const sp = f.husb === id ? f.wife : f.husb;
      const kids = f.chil.filter((c: string) => P[c]);
      return `<div class="marr"><p>${multi ? `<b>${['First', 'Second', 'Third', 'Fourth'][i]} union:</b> ` : ''}${sp ? plink(sp) : '<span class="muted">spouse unknown</span>'} ${f.marriage?.date ? `<span class="muted">m. ${esc(f.marriage.date.text)}${f.marriage.place ? ', ' + esc(shortPlace(f.marriage.place)) : ''}</span>` : ''} ${badge(f.badge)}</p>
      ${f.note ? `<p class="muted">${esc(f.note)}</p>` : ''}
      ${kids.length ? `<p class="kids">Children: ${kids.map((c: string) => plink(c)).join(', ')}</p>` : ''}</div>`;
    }).join('')}</div>`);
  }
  return out.join('');
}

export function person(args: string[]): Page {
  const id = args[0];
  const p = P[id];
  if (!p) return notFound();
  if (p.living) {
    return { title: p.name, html: `${crumbs(['Dossiers', 'dossiers'], [p.name])}<article class="sheet"><h1>${esc(p.name)}</h1><p class="lede">This person is living. To protect privacy, the public site publishes no dates, places, or notes for living relatives. This is enforced when the site is built, not hidden in the browser.</p><p><a class="btn" href="${url('dossiers')}">Browse dossiers</a></p></article>` };
  }
  const dos = p.dossier;
  const recent: string[] = store.get('recent', []);
  store.set('recent', [id, ...recent.filter((x) => x !== id)].slice(0, 6));
  const bmOn = (store.get('bm', []) as string[]).includes(id);
  const claims = dos?.claims || [
    ...(p.birth?.date || p.birth?.place ? [{ text: `Born ${dtext(p.birth)}${p.birth.place ? ' in ' + shortPlace(p.birth.place) : ''}.`, badge: p.badge }] : []),
    ...(p.death?.date || p.death?.place ? [{ text: `Died ${dtext(p.death)}${p.death.place ? ' in ' + shortPlace(p.death.place) : ''}.`, badge: p.badge }] : []),
  ];
  const lines = dos?.lines || [p.surname];
  const srcIdx: any[] = [
    ...p.sources.map((s: string) => ({ label: D.sources[s].title, urls: D.sources[s].urls, note: D.sources[s].publ })),
    ...(dos?.sources || []).map((s: any) => ({ label: s.label, urls: [s.url] })),
  ];
  const disputed = (p.famc || []).map((f: string) => F[f]).filter((f: any) => f?.badge === 'disproved');
  const story = dos?.story || (p.note ? [p.note] : ['No narrative written yet.']);
  const speech = [dos?.headline, ...story].filter(Boolean).join('. ');
  const fb = issueUrl(`Correction or photo for ${p.name} (${id})`, `Person: ${p.name} (${id})\n\nWhat should be corrected, or what would you like to share (photo, letter, census clipping, recipe, story)?\n\n(Please do not include details about living people.)`);
  return {
    title: p.name,
    html: `${crumbs(['Dossiers', 'dossiers'], [p.name])}
<article class="sheet dossier">
 <header class="dhead"><div>
  <p class="kicker">${esc(lines.join(' · '))} line</p>
  <h1>${esc(p.name)}</h1>
  ${dos?.headline ? `<p class="deck">${esc(dos.headline)}</p>` : ''}
  <p>${badge(p.badge)} <span class="muted tn">${life(p)}</span></p>
  ${p.aliases?.length ? `<p class="aka"><b>Also recorded as:</b> ${p.aliases.map(esc).join(' · ')}</p>` : ''}
 </div>
 <div class="tools noprint"><button class="btn small alt" id="bm">${bmOn ? '★ Bookmarked' : '☆ Bookmark'}</button> <button class="btn small alt" id="tts" aria-pressed="false">🔈 Read aloud (off)</button> <button class="btn small alt" onclick="window.print()">🖨 Print keepsake</button></div></header>
 <div class="dbody">
  <div class="story">${story.map((s: string) => `<p>${linkify(s, id)}</p>`).join('')}
   ${disputed.length ? `<aside class="factcheck"><b>Fact-check</b> ${disputed.map((f: any) => esc(f.note)).join(' ')} ${badge('disproved')}</aside>` : ''}
   <h3>Claims &amp; verification</h3>
   <table class="claims"><tbody>${claims.map((c: any) => `<tr><td>${esc(c.text)}</td><td>${badge(c.badge)}</td></tr>`).join('')}</tbody></table>
   <h3>Family connections</h3>${famBlock(id)}
   <h3>Sources &amp; footnotes</h3>
   <ol class="foot">${srcIdx.map((s) => `<li>${esc(s.label)}${s.note ? ` <span class="muted">(${esc(s.note)})</span>` : ''} ${(s.urls || []).map((u: string) => `<a href="${esc(u)}" target="_blank" rel="noopener">link ↗</a>`).join(' ')}</li>`).join('') || '<li class="muted">No citations yet. Help add one below.</li>'}</ol>
  </div>
  <aside class="factbox"><h3>Fact box</h3>
   <dl><dt>Born</dt><dd>${esc(dtext(p.birth) || 'unknown')}${p.birth?.place ? '<br>' + esc(shortPlace(p.birth.place)) : ''}</dd>
   <dt>Died</dt><dd>${esc(dtext(p.death) || 'unknown')}${p.death?.place ? '<br>' + esc(shortPlace(p.death.place)) : ''}</dd>
   <dt>Surname line</dt><dd>${esc(p.surname)}</dd></dl>
   <p class="noprint"><a class="btn small" href="${url('tree/' + id)}">View in tree</a></p>
   <div class="plates"><div class="plate"><span>📷</span>Photo needed</div><div class="plate"><span>✉</span>Scanned letter</div><div class="plate"><span>📰</span>Census clipping</div><div class="plate"><span>🍲</span>Recipe or story</div></div>
   <p class="noprint"><a class="btn small alt" href="${esc(fb)}" target="_blank" rel="noopener">Suggest a correction or share a photo</a></p>
  </aside>
 </div></article>`,
    mount: (el) => {
      el.querySelector('#bm')?.addEventListener('click', (e) => {
        let b: string[] = store.get('bm', []);
        b = b.includes(id) ? b.filter((x) => x !== id) : [id, ...b];
        store.set('bm', b);
        (e.target as HTMLElement).textContent = b.includes(id) ? '★ Bookmarked' : '☆ Bookmark';
      });
      const tts = el.querySelector<HTMLButtonElement>('#tts');
      if (!('speechSynthesis' in window)) tts?.remove();
      tts?.addEventListener('click', () => {
        const on = tts.getAttribute('aria-pressed') === 'true';
        speechSynthesis.cancel();
        if (!on) speechSynthesis.speak(new SpeechSynthesisUtterance(speech));
        tts.setAttribute('aria-pressed', String(!on));
        tts.textContent = on ? '🔈 Read aloud (off)' : '⏹ Stop reading';
      });
      return () => speechSynthesis?.cancel();
    },
  };
}

export function dossiers(_a: string[], q: URLSearchParams): Page {
  const list = Object.values(P).filter((p: any) => !p.living).sort((a: any, b: any) => (a.surname + a.given).localeCompare(b.surname + b.given)) as any[];
  const feat = list.filter((p) => p.dossier);
  const lines = [...new Set(feat.flatMap((p) => p.dossier.lines))].sort() as string[];
  const bf = q.get('badge'), ln = q.get('line');
  const shown = list.filter((p) => (!bf || p.badge === bf) && (!ln || (p.dossier?.lines || [p.surname]).includes(ln)));
  const chip = (label: string, href: string, on: boolean) => `<a class="chip ${on ? 'on' : ''}" href="${href}">${esc(label)}</a>`;
  return {
    title: 'Dossiers',
    html: `${crumbs(['Dossiers'])}<h1>Ancestor Dossiers</h1>
<p class="lede">${feat.length} illustrated dossiers and ${list.length} people in all. Every profile carries a verification badge.</p>
<div class="chips noprint">${chip('All', url('dossiers'), !bf && !ln)}${Object.keys(BADGES).map((b) => chip(BADGES[b].label, url('dossiers?badge=' + b), bf === b)).join('')}</div>
<div class="chips noprint">${lines.map((l) => chip(l, url('dossiers?line=' + encodeURIComponent(l)), ln === l)).join('')}</div>
<h2>Featured dossiers</h2><div class="cards">${shown.filter((p) => p.dossier).map((p) => `<a class="card xref" data-pid="${p.id}" href="${url('person/' + p.id)}"><b>${esc(p.name)}</b><span class="muted">${esc(p.dossier.headline)}</span>${badge(p.badge)}</a>`).join('') || '<p class="muted">No dossiers match.</p>'}</div>
<h2>Everyone (A–Z by surname)</h2><div class="cards slim">${shown.map((p) => pcard(p.id)).join('')}</div>`,
  };
}

export function bounty(): Page {
  return {
    title: 'Bounty Board',
    html: `${crumbs(['Brick Wall Bounty Board'])}<h1>Brick Wall Bounty Board</h1><p class="lede">Open mysteries a relative could help solve. Found a record? Open an issue with the link or a scan: no sign-in beyond GitHub is needed.</p>
<div class="bounties">${D.bounties.map((b: any) => `<article class="sheet bty"><span class="stamp">WANTED</span><h3>${esc(b.title)}</h3><p>${esc(b.text)}</p><p>${badge(b.badge)} ${plink(b.person, 'Open dossier')} <a class="btn small alt noprint" target="_blank" rel="noopener" href="${esc(issueUrl('Research lead: ' + b.title, 'Lead / record link:\n'))}">I can help</a></p></article>`).join('')}</div>`,
  };
}

export function sources(): Page {
  const gs = Object.values(D.sources) as any[];
  return {
    title: 'Sources',
    html: `${crumbs(['Sources'])}<h1>Sources &amp; Method</h1>
<p class="lede">Raw GEDCOM data and the curated research layer are kept apart, so editorial stories, badges and citations survive any future export.</p>
<section class="sheet"><h2>Verification badges</h2>${Object.keys(BADGES).map((k) => `<p>${badge(k)} ${esc(BADGES[k].tip)}</p>`).join('')}</section>
<section class="sheet"><h2>Privacy</h2><p>This is the <b>Public View</b>. Living relatives are minimized at build time: no dates, places, notes, addresses, emails or phone numbers are published. Names appear as “Living Surname”. ${D.meta.showLiving ? 'This build shows living names.' : ''}</p></section>
<section class="sheet"><h2>GEDCOM source records</h2><ol class="foot">${gs.map((s) => `<li id="${s.id}"><b>${esc(s.title)}</b> <span class="muted">${esc(s.author)}${s.publ ? ' · ' + esc(s.publ) : ''}</span><br>${esc(s.note)} ${s.urls.map((u: string) => `<a target="_blank" rel="noopener" href="${esc(u)}">link ↗</a>`).join(' ')}</li>`).join('')}</ol></section>
<section class="sheet"><h2>Research addendum links</h2><ul class="links">${D.extSources.map((s: any) => `<li><a target="_blank" rel="noopener" href="${esc(s.url)}">${esc(s.label)} ↗</a> ${[...new Set(s.persons)].map((x: any) => plink(x)).join(', ')}</li>`).join('')}</ul></section>
<p><a class="btn" href="${url('bounty')}">Brick Wall Bounty Board</a></p>`,
  };
}

export function notFound(): Page {
  return { title: 'Not found', html: `${crumbs(['Not found'])}<h1>Page not found</h1><p>That page is not in the encyclopedia. <a href="${url()}">Return home</a> or use <b>Surprise me</b>.</p>` };
}
