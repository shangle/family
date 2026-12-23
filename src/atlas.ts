import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { D, P, url, esc, badge, crumbs, plink, Page } from './util';

export function atlas(): Page {
  const routes: any[] = D.atlas;
  const years = routes.flatMap((r) => r.steps.map((s: any) => s.year));
  const min = Math.min(...years), max = Math.max(...years);
  return {
    title: 'Migration Atlas',
    html: `${crumbs(['Migration Atlas'])}<h1>Migration Atlas</h1>
<div class="atlasbar noprint">
 <button class="btn small" id="play">▶ Play</button>
 <input type="range" id="yr" min="${min}" max="${max}" value="${max}" step="1" aria-label="Year">
 <b class="tn" id="yrl">${max}</b>
 <span class="legend2"><i class="ln solid"></i> documented <i class="ln dash"></i> inferred / approximate</span>
</div>
<div class="chips noprint" id="rchips">${routes.map((r) => `<button class="chip on" data-r="${r.id}" style="--c:${r.color}">${esc(r.name)}</button>`).join('')}</div>
<div class="atlas"><div id="map" role="application" aria-label="Migration map"></div><ol class="steps" id="steps"></ol></div>`,
    mount: (el) => {
      const map = L.map(el.querySelector<HTMLElement>('#map')!, { worldCopyJump: true }).setView([45, -40], 3);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', { attribution: '© OpenStreetMap contributors © CARTO', maxZoom: 12 }).addTo(map);
      const layer = L.layerGroup().addTo(map);
      const on = new Set(routes.map((r) => r.id));
      let year = max, timer: any = null, lastCount = -1;
      const yr = el.querySelector<HTMLInputElement>('#yr')!, yrl = el.querySelector('#yrl')!, steps = el.querySelector('#steps')!;
      const markers: Record<string, L.CircleMarker> = {};
      function draw(fit = true) {
        layer.clearLayers();
        const pts: L.LatLngExpression[] = [];
        let items = '';
        for (const r of routes) {
          if (!on.has(r.id)) continue;
          const vis = [...r.steps].sort((a, b) => a.year - b.year).filter((s: any) => s.year <= year);
          vis.forEach((s: any, i: number) => {
            const ll: L.LatLngExpression = [s.lat, s.lon];
            pts.push(ll);
            const inferred = s.certainty === 'inferred';
            const m = L.circleMarker(ll, { radius: 7, color: '#fff', weight: 2, fillColor: r.color, fillOpacity: inferred ? 0.55 : 1 })
              .bindPopup(`<div class="pop"><b>${esc(s.name)}</b><br><span class="tn">${s.year}</span> · ${badge(s.certainty === 'inferred' ? 'unverified' : s.certainty)}<p>${esc(s.text)}</p>${s.person && P[s.person] && !P[s.person].living ? `<a class="xref" data-pid="${s.person}" href="${url('person/' + s.person)}">Open mini-dossier: ${esc(P[s.person].name)}</a>` : ''}</div>`)
              .addTo(layer);
            markers[r.id + s.year + s.name] = m;
            if (i > 0 && !r.pins) {
              const prev = vis[i - 1];
              L.polyline([[prev.lat, prev.lon], ll], { color: r.color, weight: 3, opacity: 0.85, dashArray: inferred || prev.certainty === 'inferred' ? '7 8' : undefined }).addTo(layer);
            }
            items += `<li data-k="${esc(r.id + s.year + s.name)}" style="--c:${r.color}"><b class="tn">${s.year}</b> ${esc(s.name)} ${inferred ? '<em>(approx.)</em>' : ''}</li>`;
          });
        }
        steps.innerHTML = items || '<li class="muted">No steps yet at this year.</li>';
        if (fit && pts.length && pts.length !== lastCount) map.fitBounds(L.latLngBounds(pts as any), { padding: [40, 40], maxZoom: 6, animate: !timer });
        lastCount = pts.length;
      }
      yr.addEventListener('input', () => { year = +yr.value; yrl.textContent = String(year); draw(); });
      el.querySelector('#rchips')!.addEventListener('click', (e) => {
        const b = (e.target as HTMLElement).closest('button') as HTMLElement | null;
        if (!b) return;
        const id = b.dataset.r!;
        on.has(id) ? on.delete(id) : on.add(id);
        b.classList.toggle('on', on.has(id));
        lastCount = -1; draw();
      });
      steps.addEventListener('click', (e) => {
        const li = (e.target as HTMLElement).closest('li') as HTMLElement | null;
        const m = li && markers[li.dataset.k!];
        if (m) { map.flyTo(m.getLatLng(), Math.max(map.getZoom(), 6)); m.openPopup(); }
      });
      const play = el.querySelector<HTMLButtonElement>('#play')!;
      play.addEventListener('click', () => {
        if (timer) { clearInterval(timer); timer = null; play.textContent = '▶ Play'; return; }
        if (year >= max) year = min;
        play.textContent = '⏸ Pause';
        timer = setInterval(() => {
          year = Math.min(max, year + 3);
          yr.value = String(year); yrl.textContent = String(year); draw();
          if (year >= max) { clearInterval(timer); timer = null; play.textContent = '▶ Play'; }
        }, 140);
      });
      draw();
      setTimeout(() => map.invalidateSize(), 50);
      return () => { clearInterval(timer); map.remove(); };
    },
  };
}
