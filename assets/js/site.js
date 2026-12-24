(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FILES = 'https://github.com/dheerajshetty07/dheerajshetty07.github.io/blob/main/workflows/';

  /* Hero: Maya's steps. Each one lights up these boxes (names) and links (e1 to e7). */
  const steps = [
    'caller token e1',
    'caller room agent e2 e3',
    'caller room agent gemini e2 e3 e4',
    'gemini agent tool store e4 e5 e6',
    'caller agent room e2 e3 e7',
  ].map((s) => s.split(' '));
  const buttons = $$('#steps button');
  const parts = $$('.sys [data-k]');
  let intro;
  const show = (i) => {
    parts.forEach((g) => {
      g.classList.toggle('on', steps[i].includes(g.dataset.k));
      g.classList.toggle('rev', i === 4 && ['e2', 'e3'].includes(g.dataset.k));
    });
    buttons.forEach((b, j) => (j === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
  };
  // Plays through once, one timer at a time, and stops for good on the first click.
  const next = (i) => { show(i); if (i < 4) intro = setTimeout(next, 2800, i + 1); };
  buttons.forEach((b, i) => b.addEventListener('click', () => { clearTimeout(intro); show(i); }));
  if (still) show(0); else next(0);

  /* Automations dialog. The data loads the first time someone opens a workflow. */
  const dlg = $('#wa');
  const map = $('#map'), chat = $('#chat'), log = $('#log'), canvas = $('#canvas'), live = $('#live');
  const sleep = (ms) => new Promise((r) => setTimeout(r, still ? ms / 3 : ms));
  let flows, F, key, run = 0;
  const load = () => (flows ||= fetch('assets/js/flows.json').then((r) => {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).catch((e) => { flows = null; throw e; }));

  const drawMap = (f) => {
    const xs = f.n.map((n) => n[1]), ys = f.n.map((n) => n[2]);
    const x0 = Math.min(...xs) - 70, y0 = Math.min(...ys) - 110;
    const w = Math.max(...xs) + 170 - x0, h = Math.max(...ys) + 200 - y0;
    const u = Math.max(w, h * 2.6) / 3820;
    const link = ([a, b, tool]) => {
      const [, x, y] = f.n[a], [, X, Y] = f.n[b];
      const d = tool ? `M${x + 48} ${y}C${x + 48} ${y - 60} ${X + 90} ${Y + 170} ${X + 90} ${Y + 96}`
        : X <= x + 96 ? `M${x + 96} ${y + 48}h40V${(y + Y) / 2 + (Math.abs(y - Y) < 120 ? 130 : 48)}H${X - 40}V${Y + 48}H${X}`
          : `M${x + 96} ${y + 48}C${x + 170} ${y + 48} ${X - 80} ${Y + 48} ${X} ${Y + 48}`;
      return `<path class="we" data-e="${a}-${b}" d="${d}"/>`;
    };
    const box = ([name, x, y], i) => {
      const t = f.tags[name];
      return `<rect class="wn" data-n="${i}" x="${x}" y="${y}" width="${name === 'Cordexa AI Agent' ? 130 : 96}" height="96" rx="22"/>`
        + (t ? `<text class="wt" text-anchor="${t[3] || 'start'}" x="${x + t[1]}" y="${y + (t[2] > 99 ? 96 + (t[2] - 96) * u : t[2])}">${t[0]}</text>` : '');
    };
    return `<svg style="--u:${u}" viewBox="${x0} ${y0} ${w} ${h}" role="img" aria-label="Map of the ${f.title} workflow">${f.e.map(link).join('')}${f.n.map(box).join('')}</svg>`;
  };

  const add = (box, tag, cls, text) => {
    const n = document.createElement(tag);
    n.className = cls;
    n.textContent = text;
    box.append(n);
    box.scrollTop = 1e5;
    return n;
  };

  const play = async (k) => {
    const id = ++run;
    chat.replaceChildren();
    log.replaceChildren();
    $$('#scen button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === k));
    for (const t of F.s[k]) {
      $$('.on,.done', map).forEach((n) => n.classList.remove('on', 'done'));
      if (t.ev) add(chat, 'p', 'ev', t.ev);
      if (t.file) add(chat, 'p', t.ev ? 'me doc src' : 'me doc', t.file);
      if (t.t) add(chat, 'p', 'me', t.t);
      await sleep(500);
      for (let j = 0; j < t.p.length; j++) {
        if (id !== run) return;
        const n = t.p[j], name = F.n[n][0], line = t.l?.[name] || F.say[name];
        $$('.on', map).forEach((x) => x.classList.replace('on', 'done'));
        $(`[data-n="${n}"]`, map).classList.add('on');
        t.p.slice(0, j).forEach((p) => $(`[data-e="${p}-${n}"]`, map)?.classList.add('done'));
        if (line) add(log, 'li', '', line);
        if (name === t.a) {
          if (t.none) add(chat, 'p', 'ev', t.none);
          else {
            const m = add(chat, 'p', 'bot', t.r);
            if (t.subj) { const b = document.createElement('b'); b.textContent = t.subj + '\n\n'; m.prepend(b); }
            chat.scrollTop += m.getBoundingClientRect().top - chat.getBoundingClientRect().top - 4;
          }
        }
        await sleep(line ? 650 : 170);
      }
      await sleep(1100);
      if (id !== run) return;
    }
  };

  /* n8n's own canvas sits over the screenshot and only appears once it says it is ready. */
  const HOST = 'https://n8n-preview-service.internal.n8n.cloud';
  const clearLive = () => { live.replaceChildren(); live.classList.remove('ready'); };
  const embed = async () => {
    clearLive();
    if (innerWidth < 700) return;
    const k = key;
    try {
      const [json] = await Promise.all([fetch(`workflows/${k}.json`).then((r) => (r.ok ? r.text() : Promise.reject())), import('./n8n-demo.bundled.js')]);
      if (k !== key || !dlg.open || dlg.dataset.v !== 'flow') return;
      const el = document.createElement('n8n-demo');
      for (const [a, v] of Object.entries({ src: HOST + '/workflows/demo', theme: 'dark', hidecanvaserrors: 'true', clicktointeract: 'true', collapseformobile: 'false' })) el.setAttribute(a, v);
      el.workflow = json;
      el.style.setProperty('--n8n-workflow-min-height', `${live.clientHeight}px`);
      live.replaceChildren(el);
      await el.updateComplete;
      const frame = el.shadowRoot?.querySelector('iframe');
      if (frame) frame.title = `${F.title} in n8n`;
    } catch { /* the screenshot stays */ }
  };
  addEventListener('message', (e) => {
    if (e.origin === HOST && String(e.data).includes('n8nReady')) setTimeout(() => live.firstChild && live.classList.add('ready'), 1500);
  });

  const tab = (v) => {
    dlg.dataset.v = v;
    $$('#tabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v));
    if (v === 'run') { clearLive(); play(F.scen[0][0]); return; }
    run++;
    canvas.src = `assets/img/site/${key}-canvas.webp`;
    canvas.alt = `The ${F.title} workflow on the n8n canvas`;
    $('#file').href = `${FILES}${key}.json`;
    embed();
  };

  $('#autos').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-open]');
    if (!b) return;
    let data;
    try { data = await load(); } catch { location.href = `${FILES}${b.dataset.f}.json`; return; }
    if (dlg.open) return;
    key = b.dataset.f;
    F = data[key];
    $('#wah').textContent = F.title;
    $('#fnote').textContent = F.note;
    $('#fnote').hidden = !F.note;
    map.innerHTML = drawMap(F);
    $('#scen').innerHTML = F.scen.map(([k, t]) => `<button data-k="${k}">${t}</button>`).join('');
    dlg.showModal();
    tab(b.dataset.open);
  });
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.dataset.v !== dlg.dataset.v) tab(b.dataset.v); });
  $('#scen').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) play(b.dataset.k); });
  $('#shut').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => { run++; clearLive(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  /* Project list */
  $('#filters').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    $$('#filters button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    $$('#list li').forEach((li) => { li.hidden = b.dataset.c !== 'All' && $('.k', li).textContent !== b.dataset.c; });
  });
  const peek = $('#peek');
  if (matchMedia('(hover:hover) and (min-width:941px)').matches) {
    $('#list').addEventListener('pointermove', (e) => {
      const a = e.target.closest('a');
      if (!a) return;
      const src = `assets/img/site/p-${a.dataset.p}.webp`;
      if (!peek.src.endsWith(src)) peek.src = src;
      peek.style.transform = `translate(${Math.min(e.clientX + 28, innerWidth - 320)}px,${Math.min(e.clientY - 90, innerHeight - 270)}px)`;
      peek.classList.add('show');
    });
    $('#list').addEventListener('pointerleave', () => peek.classList.remove('show'));
  }
})();
