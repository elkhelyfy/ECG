/* Tracés de vrais patients : PTB-XL 1.0.3 (PhysioNet, CC BY 4.0).
   data/ptbxl/manifest.json décrit chaque enregistrement ; <id>.i16 = Int16 little-endian, dérivation par dérivation, en µV.
   load() renvoie un objet compatible avec Paper.set (fs, duration, N, leads en mV) ; pas d'événements :
   les annotations et les mesures exactes restent réservées aux tracés simulés. */
(function (root) {
  'use strict';
  const BASE = 'data/ptbxl/';
  let man = null;
  const cache = {};
  const ready = fetch(BASE + 'manifest.json')
    .then(r => (r.ok ? r.json() : null))
    .then(m => { man = m; return m; })
    .catch(() => null);

  const forCase = id => (man ? man.records.filter(r => r.caseId === id) : []);

  // détection simple des QRS (énergie de la dérivée sur DII + V5) : suffit pour la fréquence et les RR
  function rpeaks(leads, fs) {
    const a = leads.II, b = leads.V5, N = a.length, e = new Float32Array(N);
    for (let i = 1; i < N; i++) { const d1 = a[i] - a[i - 1], d2 = b[i] - b[i - 1]; e[i] = d1 * d1 + d2 * d2; }
    const w = Math.round(0.08 * fs), m = new Float32Array(N);
    let s = 0;
    for (let i = 0; i < N; i++) { s += e[i]; if (i >= w) s -= e[i - w]; m[i] = s; }
    const sorted = Array.from(m).sort((x, y) => x - y), thr = 0.3 * sorted[Math.floor(N * 0.985)];
    const out = [], refr = Math.round(0.26 * fs);
    for (let i = 1; i < N - 1; i++) {
      if (m[i] > thr && m[i] >= m[i - 1] && m[i] >= m[i + 1] && (!out.length || i - out[out.length - 1] > refr)) out.push(i);
      else if (out.length && i - out[out.length - 1] <= refr && m[i] > m[out[out.length - 1]]) out[out.length - 1] = i;
    }
    return out.map(i => i / fs);
  }

  async function load(rec) {
    if (cache[rec.id]) return cache[rec.id];
    await ready;
    const buf = await (await fetch(BASE + rec.file)).arrayBuffer();
    const v = new DataView(buf), N = man.samples, leads = {};
    man.leads.forEach((l, j) => {
      const f = new Float32Array(N);
      for (let i = 0; i < N; i++) f[i] = v.getInt16((j * N + i) * 2, true) / 1000;
      leads[l] = f;
    });
    const d = { fs: man.fs, duration: N / man.fs, N, leads, bg: [], real: rec };
    d.peaks = rpeaks(leads, man.fs);
    return (cache[rec.id] = d);
  }

  const who = rec => `${rec.sex === 'F' ? 'Femme' : 'Homme'}, ${rec.age90plus ? '90 ans ou plus' : (rec.age != null ? rec.age + ' ans' : 'âge inconnu')}`;

  // texte pour l'assistant et pour la légende sous le tracé
  function describe(rec, d) {
    const rr = d && d.peaks ? d.peaks.slice(1).map((t, i) => t - d.peaks[i]) : [];
    const mean = rr.length ? rr.reduce((x, y) => x + y, 0) / rr.length : 0;
    const lo = rr.length ? Math.min(...rr) : 0, hi = rr.length ? Math.max(...rr) : 0;
    return [
      `TRACÉ RÉEL (pas une simulation) : enregistrement PTB-XL n° ${rec.id}, ${who(rec)}, 12 dérivations, 10 s à 500 Hz.`,
      `Compte rendu original (souvent en allemand ou en anglais) : « ${rec.report} ».`,
      `Codes diagnostiques SCP (validés par un cardiologue : ${rec.validated ? 'oui' : 'non'}) : ${Object.keys(rec.scp || {}).join(', ')}.`,
      rr.length ? `Mesure automatique simple : ${d.peaks.length} QRS détectés, fréquence moyenne ${Math.round(60 / mean)}/min, RR de ${Math.round(lo * 1000)} à ${Math.round(hi * 1000)} ms (${hi - lo < 0.08 ? 'régulier' : 'irrégulier'}). Les autres intervalles ne sont pas mesurés automatiquement sur un tracé réel : raisonne sur ce qui est attendu pour ce diagnostic et invite l'étudiant à mesurer au compas.` : ''
    ].filter(Boolean).join('\n');
  }

  root.Real = { ready, forCase, load, describe, who, source: () => man && man.source };
})(window);
