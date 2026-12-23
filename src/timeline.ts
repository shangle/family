import { D, P, url, esc, crumbs, plink, eraOf, ERAS, Page } from './util';

export function timeline(): Page {
  const evs: any[] = D.timeline.map((e: any) => ({ ...e, era: eraOf(e.y) }));
  const lines = [...new Set(evs.map((e) => e.line))].sort() as string[];
  const cats = [...new Set(evs.map((e) => e.cat))].sort() as string[];
  const eras = ERAS.map((e) => e[0]);
  const sel = { line: new Set<string>(), era: new Set<string>(), cat: new Set<string>(), world: true };
  const grp = (name: string, vals: string[]) => `<div class="chips" data-g="${name}"><b>${name}</b>${vals.map((v) => `<button class="chip" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div>`;
  return {
    title: 'Timeline',
    html: `${crumbs(['Timeline'])}<h1>Chronological Timeline</h1>
<div class="noprint">${grp('line', lines)}${grp('era', eras)}${grp('cat', cats)}<label class="chk"><input type="checkbox" id="world" checked> Show US &amp; world context</label></div>
<ol class="tl" id="tl"></ol>`,
    mount: (el) => {
      const ol = el.querySelector('#tl')!;
      const draw = () => {
        const shown = evs.filter((e) => (!sel.line.size || sel.line.has(e.line) || e.line === 'General') && (!sel.era.size || sel.era.has(e.era)) && (!sel.cat.size || sel.cat.has(e.cat)) && (sel.world || !e.world));
        let lastEra = '';
        ol.innerHTML = [...shown].sort((a, b) => a.y - b.y || (a.m || 0) - (b.m || 0)).map((e) => {
          const head = e.era !== lastEra ? `<li class="era">${e.era}</li>` : '';
          lastEra = e.era;
          return `${head}<li class="ev ${e.world ? 'world' : ''}"><span class="y tn">${e.y}</span><div><b>${esc(e.title)}</b><br><span class="muted">${esc(e.cat)} · ${esc(e.line)}${e.m ? ` · ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][e.m - 1]} ${e.d}` : ''}</span> ${e.person && P[e.person] && !P[e.person].living ? plink(e.person, 'Dossier →') : ''}</div></li>`;
        }).join('') || '<li class="muted">No events match these filters.</li>';
      };
      el.addEventListener('click', (e) => {
        const b = (e.target as HTMLElement).closest('.chip') as HTMLElement | null;
        if (!b || !b.dataset.v) return;
        const g = (b.parentElement as HTMLElement).dataset.g as 'line' | 'era' | 'cat';
        const s = sel[g]; const v = b.dataset.v;
        s.has(v) ? s.delete(v) : s.add(v);
        b.classList.toggle('on', s.has(v));
        draw();
      });
      el.querySelector('#world')!.addEventListener('change', (e) => { sel.world = (e.target as HTMLInputElement).checked; draw(); });
      draw();
    },
  };
}
