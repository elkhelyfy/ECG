/* Bruits du cœur synchronisés avec le tracé affiché (Web Audio, synthèse en direct, aucun fichier son).
   B1 (« toum ») : fermeture des valves mitrale et tricuspide, juste après le début du QRS.
   B2 (« ta ») : fermeture des valves aortique et pulmonaire, à la fin de l'onde T.
   L'intensité suit la physiologie : PR court = B1 fort, PR long = B1 doux, FA = B1 variable,
   ESV précoce = B1 sourd et pas de B2 (pas d'éjection). Un curseur jaune parcourt la bande de rythme. */
(function (root) {
  'use strict';
  let ctx = null, active = null;

  function audio() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // un bruit = deux composantes amorties (fondamentale grave + harmonique audible sur un haut-parleur de téléphone) + souffle bref
  function thump(at, o) {
    const a = ctx, out = a.createGain();
    out.gain.value = o.gain;
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.cut;
    out.connect(lp); lp.connect(a.destination);
    [[o.f, 1], [o.f * 2.1, 0.55], [o.f * 3.3, 0.22]].forEach(([f, k], i) => {
      const osc = a.createOscillator(), g = a.createGain();
      osc.frequency.setValueAtTime(f * 1.15, at); osc.frequency.exponentialRampToValueAtTime(f, at + o.dur * 0.6);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(k, at + 0.008 + i * 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, at + o.dur);
      osc.connect(g); g.connect(out); osc.start(at); osc.stop(at + o.dur + 0.02);
    });
    const n = Math.round(a.sampleRate * o.dur), buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.18));
    const src = a.createBufferSource(), bp = a.createBiquadFilter(), ng = a.createGain();
    bp.type = 'bandpass'; bp.frequency.value = o.f * 2.5; bp.Q.value = 1.2; ng.gain.value = 0.35;
    src.buffer = buf; src.connect(bp); bp.connect(ng); ng.connect(out); src.start(at);
  }
  const S1 = (at, k) => { thump(at, { f: 48, dur: 0.13, gain: 0.5 * k, cut: 420 }); thump(at + 0.022, { f: 55, dur: 0.1, gain: 0.32 * k, cut: 420 }); };
  const S2 = (at, k) => thump(at, { f: 72, dur: 0.085, gain: 0.42 * k, cut: 600 });

  // battements d'un tracé : [{ t1 (B1), t2 (B2 ou null), k1, k2 }]
  function beatsOf(d) {
    if (!d) return [];
    if (!d.events) {
      const p = d.peaks || [];
      return p.map((t, i) => { const rr = i ? t - p[i - 1] : (p[1] - p[0]) || 0.8; return { t1: t + 0.03, t2: t + 0.4 * Math.sqrt(rr) - 0.02, k1: 1, k2: 1 }; });
    }
    const P = d.events.filter(e => e.type === 'P');
    return d.events.filter(e => e.type === 'QRS').map(q => {
      const p = P.find(x => x.qrsT && Math.abs(x.qrsT - q.t) < 0.005), rr = q.rr || 0.8;
      let k1 = 1;
      if (p) k1 = Math.max(0.45, Math.min(1.35, 1.35 - (q.t - p.t - 0.12) * 3.2));   // PR court = B1 claqué
      else k1 = Math.max(0.55, Math.min(1.3, 1.45 - rr * 0.8));                         // sans P (FA…) : dépend du RR précédent
      const early = rr < 0.55 && /pvc|vt/.test(q.m);
      const qt = (q.tPeak || q.t + 0.3) + ((q.morph && q.morph.tEnd) || 0.075) - q.t;
      return { t1: q.t + 0.035, t2: early ? null : q.t + qt - 0.01, k1: early ? 0.5 : k1, k2: rr < 0.4 ? 0.6 : 1 };
    });
  }

  function stop() {
    if (!active) return;
    clearInterval(active.timer); cancelAnimationFrame(active.raf);
    active.head.remove(); active.btn.setAttribute('aria-pressed', 'false');
    active.paper.host.removeEventListener('ecg:set', active.onSet);
    active = null;
  }

  function start(paper, btn) {
    const a = audio(); if (!a) { btn.title = 'Son indisponible sur ce navigateur'; return; }
    stop();
    const head = document.createElement('div'); head.className = 'snd-head';
    paper.host.append(head);
    const st = { paper, btn, head, beats: [], span: 10, t0: a.currentTime + 0.1, next: 0, loop: 0 };
    const load = () => {
      st.beats = beatsOf(paper.data);
      st.span = Math.min(paper.data ? paper.data.duration : 10, 250 / paper.speed);
      st.t0 = a.currentTime + 0.1; st.loop = 0; st.next = 0;
    };
    load();
    st.onSet = () => load();
    paper.host.addEventListener('ecg:set', st.onSet);
    // ordonnanceur : programme les bruits 0,25 s à l'avance, en boucle sur la portion visible du tracé
    st.timer = setInterval(() => {
      if (!paper.host.offsetParent) { stop(); return; }
      const horizon = a.currentTime + 0.25;
      for (;;) {
        if (!st.beats.length) break;
        const b = st.beats[st.next], base = st.t0 + st.loop * st.span;
        if (b.t1 >= st.span) { st.next = 0; st.loop++; continue; }
        const at = base + b.t1; if (at > horizon) break;
        if (b.t1 >= 0 && at >= a.currentTime - 0.02) { S1(at, b.k1); if (b.t2 != null && b.t2 < st.span) S2(base + b.t2, b.k2); }
        st.next++; if (st.next >= st.beats.length) { st.next = 0; st.loop++; }
      }
    }, 60);
    const draw = () => {
      const t = ((a.currentTime - st.t0) % st.span + st.span) % st.span, r = paper.timeToPx ? paper.timeToPx(t) : null;
      if (r) { head.style.transform = `translateX(${r.x}px)`; head.style.top = r.y0 + 'px'; head.style.height = (r.y1 - r.y0) + 'px'; }
      st.raf = requestAnimationFrame(draw);
    };
    draw();
    btn.setAttribute('aria-pressed', 'true');
    active = st;
  }

  function button(paper) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'snd-btn'; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3v6a5 5 0 0 0 10 0V3"/><path d="M10 14v2a5 5 0 0 0 10 0v-3"/><circle cx="20" cy="11" r="2"/></svg><span>Bruits du cœur</span>`;
    b.addEventListener('click', () => (active && active.paper === paper ? stop() : start(paper, b)));
    return b;
  }

  // un battement immédiat (appareil de l'atelier 1) : B1 maintenant, B2 après le QT
  function beatNow(qt, k) { const a = audio(); if (!a) return; const at = a.currentTime + 0.03; S1(at, k || 1); if (qt) S2(at + qt - 0.04, 1); }
  // lecture pilotée par un curseur (ralenti, scrubbing) : joue les bruits dont l'instant est franchi entre a et b
  function crossing(beats, a, b, span) {
    if (!beats || !beats.length || !ctx || b === a) return;
    const hit = t => (b >= a ? t > a && t <= b : t > a || t <= b) && (!span || t < span);
    const now = ctx.currentTime + 0.01;
    beats.forEach(x => { if (hit(x.t1)) S1(now, x.k1); if (x.t2 != null && hit(x.t2)) S2(now, x.k2); });
  }
  // interrupteur générique (même aspect que le bouton du papier) ; ouvre le contexte audio au clic
  function toggle(onChange, label) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'snd-btn'; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3v6a5 5 0 0 0 10 0V3"/><path d="M10 14v2a5 5 0 0 0 10 0v-3"/><circle cx="20" cy="11" r="2"/></svg><span>${label || 'Bruits du cœur'}</span>`;
    b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; if (on) audio(); b.setAttribute('aria-pressed', on); onChange(on); });
    return b;
  }
  root.HeartSound = { button, start, stop, beatsOf, beatNow, crossing, toggle, unlock: audio };
})(window);
