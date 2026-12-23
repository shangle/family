import { P, F, url, esc, badge, life, parentsOf, plink, crumbs, Page } from './util';

const PRESETS: [string, string][] = [
  ['Shangle & Mapes', 'I4'],
  ['Brophy & Friend', 'I64'],
  ['Hodell & Russell', 'I76'],
  ['Lundquist & Austin', 'I43'],
  ['Sanford & Hopper', 'I29'],
];

const W = 200, H = 50, GX = 250, GY = 66;
const COLOR: Record<string, string> = { verified: '#2f6b3f', strong: '#35557a', unverified: '#c2891a', disproved: '#8c4a4a' };

export function tree(args: string[]): Page {
  const root = args[0] && P[args[0]] && !P[args[0]].living ? args[0] : 'I4';
  const options = (Object.values(P) as any[]).filter((p) => !p.living && (p.famc.length || p.fams.length)).sort((a, b) => a.name.localeCompare(b.name));
  return {
    title: 'Family Tree',
    html: `${crumbs(['Family Tree'])}
<h1>Family Tree</h1>
<div class="chips noprint">${PRESETS.map(([label, id]) => (P[id] && !P[id].living ? `<a class="chip ${id === root ? 'on' : ''}" href="${url('tree/' + id)}">${esc(label)}</a>` : '')).join('')}</div>
<div class="treebar noprint">
 <label>Root <select id="root">${options.map((p) => `<option value="${p.id}" ${p.id === root ? 'selected' : ''}>${esc(p.name)} ${life(p)}</option>`).join('')}</select></label>
 <label>Generations <select id="depth">${[3, 4, 5, 6, 8, 12].map((n) => `<option ${n === 6 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
 <button class="btn small alt" id="fit">Fit view</button><button class="btn small alt" id="expand">Expand all</button>
 <span class="muted">Drag to pan · scroll to zoom · ± to collapse a branch · click a card for details</span>
</div>
<div class="treewrap"><svg id="tsvg" role="img" aria-label="Pedigree chart"><g id="vp"></g></svg>
<aside class="panel" id="panel"><p class="muted">Select an ancestor.</p></aside></div>
<p class="muted print-only">Pedigree of ${esc(P[root].name)}</p>`,
    mount: (el) => {
      const svg = el.querySelector<SVGSVGElement>('#tsvg')!, vp = el.querySelector<SVGGElement>('#vp')!;
      const panel = el.querySelector<HTMLElement>('#panel')!;
      const collapsed = new Set<string>();
      let depth = 6, tx = 20, ty = 20, k = 1, selected = '';
      const apply = () => vp.setAttribute('transform', `translate(${tx} ${ty}) scale(${k})`);
      let bbox = { w: 1, h: 1 };
      function draw() {
        let leaf = 0;
        const nodes: any[] = [], links: string[] = [];
        const rec = (id: string, d: number): number => {
          const ps = d < depth && !collapsed.has(id) ? parentsOf(id) : [];
          const ys = ps.map((x) => rec(x, d + 1));
          const y = ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : leaf++ * GY;
          nodes.push({ id, d, y, hasP: parentsOf(id).length > 0 });
          ps.forEach((x, i) => {
            const n = nodes.find((m) => m.id === x && m.d === d + 1);
            if (n) links.push(`<path d="M${d * GX + W} ${y + H / 2} H${d * GX + W + 25} V${n.y + H / 2} H${(d + 1) * GX}" />`);
          });
          return y;
        };
        rec(root, 0);
        bbox = { w: (Math.max(...nodes.map((n) => n.d)) + 1) * GX, h: Math.max(...nodes.map((n) => n.y)) + H };
        vp.innerHTML = `<g class="links">${links.join('')}</g>` + nodes.map((n) => {
          const p = P[n.id], c = COLOR[p.badge] || '#999';
          const nm = p.name.length > 27 ? p.name.slice(0, 26) + '…' : p.name;
          return `<g class="node ${n.id === selected ? 'sel' : ''}" data-id="${n.id}" transform="translate(${n.d * GX} ${n.y})">
            <rect width="${W}" height="${H}" rx="4"/><rect width="5" height="${H}" fill="${c}"/>
            <text x="14" y="21" class="nm">${esc(nm)}</text><text x="14" y="38" class="dt">${esc(life(p))}</text>
            ${n.hasP ? `<g class="tg" data-id="${n.id}" transform="translate(${W + 11} ${H / 2})"><circle r="9"/><text y="4" text-anchor="middle">${collapsed.has(n.id) || n.d >= depth ? '+' : '−'}</text></g>` : ''}</g>`;
        }).join('');
      }
      function fit() {
        const r = svg.getBoundingClientRect();
        k = Math.min(1, (r.width - 40) / (bbox.w + 20), (r.height - 40) / (bbox.h + 20));
        k = Math.max(k, 0.25);
        tx = 20; ty = Math.max(20, (r.height - bbox.h * k) / 2);
        apply();
      }
      function select(id: string) {
        selected = id;
        const p = P[id];
        if (p.living) {
          panel.innerHTML = `<h3>${esc(p.name)}</h3><p class="muted">Living: details withheld.</p>`;
        } else {
          const unions = (p.fams || []).map((fid: string) => F[fid]).filter(Boolean);
          const famHtml = unions.length
            ? unions.map((f: any, i: number) => {
                const sp = f.husb === id ? f.wife : f.husb;
                const kids = (f.chil || []).filter((c: string) => P[c]);
                return `<div class="famrow">${unions.length > 1 ? `<h4>Union ${i + 1}</h4>` : ''}${sp && P[sp] ? `<p><b>Spouse:</b> ${plink(sp)}</p>` : ''}${kids.length ? `<p class="kids"><b>Children:</b> ${kids.map((c: string) => plink(c)).join(', ')}</p>` : ''}</div>`;
              }).join('')
            : '';
          panel.innerHTML = `<h3>${esc(p.name)}</h3><p>${badge(p.badge)}</p><p class="muted tn">${esc(life(p))}</p><p>${esc((p.dossier?.headline || p.note || '').slice(0, 220))}</p>${famHtml}
             <p><a class="btn small" href="${url('person/' + id)}">Open dossier</a> <a class="btn small alt" href="${url('tree/' + id)}">Make root</a></p>`;
        }
        svg.querySelectorAll('.node').forEach((n) => n.classList.toggle('sel', (n as HTMLElement).dataset.id === id));
      }
      draw(); fit(); select(root);
      el.querySelector('#root')!.addEventListener('change', (e) => { history.pushState({}, '', url('tree/' + (e.target as HTMLSelectElement).value)); window.dispatchEvent(new PopStateEvent('popstate')); });
      el.querySelector('#depth')!.addEventListener('change', (e) => { depth = +(e.target as HTMLSelectElement).value; draw(); fit(); });
      el.querySelector('#fit')!.addEventListener('click', fit);
      el.querySelector('#expand')!.addEventListener('click', () => { collapsed.clear(); draw(); });
      let drag: any = null, moved = 0;
      const onMove = (e: PointerEvent) => { if (!drag) return; moved++; tx = e.clientX - drag.x; ty = e.clientY - drag.y; apply(); };
      const onUp = () => { drag = null; };
      svg.addEventListener('pointerdown', (e) => { drag = { x: e.clientX - tx, y: e.clientY - ty }; moved = 0; });
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      svg.addEventListener('wheel', (e) => {
        e.preventDefault();
        const r = svg.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
        const nk = Math.min(2.5, Math.max(0.2, k * (e.deltaY < 0 ? 1.12 : 0.89)));
        tx = mx - ((mx - tx) / k) * nk; ty = my - ((my - ty) / k) * nk; k = nk; apply();
      }, { passive: false });
      svg.addEventListener('click', (e) => {
        if (moved > 4) return;
        const t = (e.target as Element).closest('.tg') as HTMLElement | null;
        if (t) { const id = t.dataset.id!; collapsed.has(id) ? collapsed.delete(id) : collapsed.add(id); draw(); return; }
        const n = (e.target as Element).closest('.node') as HTMLElement | null;
        if (n) select(n.dataset.id!);
      });
      return () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };
    },
  };
}
