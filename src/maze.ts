import { D, P, esc, crumbs, plink, store, Page } from './util';

const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export function maze(): Page {
  return {
    title: 'MindMaze',
    html: `${crumbs(['MindMaze'])}<h1>MindMaze: Family Trivia</h1><div id="mz" class="sheet maze"></div>`,
    mount: (el) => {
      const box = el.querySelector<HTMLElement>('#mz')!;
      let deck: any[] = [], i = 0, score = 0, answered = false;
      const stats = () => store.get('maze', { best: 0, plays: 0, last: 0, total: 10 });
      const start = () => { deck = shuffle(D.trivia).slice(0, 10).map((q: any) => { const o = shuffle(q.o.map((t: string, k: number) => ({ t, ok: k === q.a }))); return { ...q, opts: o }; }); i = 0; score = 0; question(); };
      const intro = () => {
        const s = stats();
        box.innerHTML = `<p class="lede">Ten questions drawn from real family stories. Your best score stays on this device.</p><p class="muted">Best: <b>${s.best}</b>/10 · Games played: ${s.plays}</p><button class="btn" id="go">Start</button>`;
        box.querySelector('#go')!.addEventListener('click', start);
      };
      function question() {
        answered = false;
        const q = deck[i];
        box.innerHTML = `<p class="kicker">Question ${i + 1} of ${deck.length} · Score ${score}</p><div class="bar"><i style="width:${(i / deck.length) * 100}%"></i></div><h2>${esc(q.q)}</h2>
          <div class="opts">${q.opts.map((o: any, k: number) => `<button class="opt" data-k="${k}">${esc(o.t)}</button>`).join('')}</div><div id="fb"></div>`;
        box.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => {
          if (answered) return; answered = true;
          const o = q.opts[+(b as HTMLElement).dataset.k!];
          if (o.ok) score++;
          box.querySelectorAll('.opt').forEach((x, k) => { x.classList.add(q.opts[k].ok ? 'right' : (x === b ? 'wrong' : 'dim')); (x as HTMLButtonElement).disabled = true; });
          box.querySelector('#fb')!.innerHTML = `<p class="${o.ok ? 'ok' : 'no'}"><b>${o.ok ? 'Correct!' : 'Not quite.'}</b> ${esc(q.why)} ${q.person && !P[q.person].living ? plink(q.person, 'Read the dossier') : ''}</p><button class="btn" id="nx">${i + 1 < deck.length ? 'Next' : 'See results'}</button>`;
          box.querySelector('#nx')!.addEventListener('click', () => { i++; i < deck.length ? question() : done(); });
        }));
      }
      function done() {
        const s = stats(); const nb = score > s.best;
        store.set('maze', { best: Math.max(s.best, score), plays: s.plays + 1, last: score, total: deck.length });
        const msg = score >= 9 ? 'Family historian!' : score >= 6 ? 'Well read.' : 'Time to browse the dossiers.';
        box.innerHTML = `<h2>${score} / ${deck.length}</h2><p class="lede">${msg} ${nb ? '<b>New personal best!</b>' : ''}</p><button class="btn" id="again">Play again</button>`;
        box.querySelector('#again')!.addEventListener('click', start);
      }
      intro();
    },
  };
}
