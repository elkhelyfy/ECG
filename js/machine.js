/* Atelier 1 : l'électrocardiographe (moniteur, imprimante, sélecteur, patient et électrodes). */
(function (root) {
  'use strict';
  const E = root.ECG, LIB = root.ECGCASES, css = root.cssVar;
  const LEADS = E.LEADS;
  const GROUPS = [['I', 'II', 'III'], ['aVR', 'aVL', 'aVF'], ['V1', 'V2', 'V3'], ['V4', 'V5', 'V6']];
  const label = l => (l === 'I' || l === 'II' || l === 'III') ? 'D' + l : l;

  const ELEC = [
    { id: 'R', name: 'Bras droit', tag: 'R', color: '#d7263d', x: 66, y: 282, pos: 'Poignet ou avant-bras droit, face interne, sur une zone non osseuse.', leads: ['I', 'II', 'aVR'] },
    { id: 'L', name: 'Bras gauche', tag: 'L', color: '#f2c230', x: 294, y: 282, pos: 'Poignet ou avant-bras gauche, face interne.', leads: ['I', 'III', 'aVL'] },
    { id: 'F', name: 'Jambe gauche', tag: 'F', color: '#2e9e5b', x: 228, y: 432, pos: 'Cheville ou jambe gauche, face interne.', leads: ['II', 'III', 'aVF'] },
    { id: 'N', name: 'Jambe droite (neutre)', tag: 'N', color: '#1c1c1c', x: 132, y: 432, pos: 'Cheville droite. Électrode de référence (terre) : elle n’entre dans aucune dérivation, elle sert à réduire les parasites.', leads: [] },
    { id: 'V1', name: 'V1', tag: 'V1', color: '#d7263d', x: 170, y: 150, pos: '4ᵉ espace intercostal droit, au bord droit du sternum.', leads: ['V1'] },
    { id: 'V2', name: 'V2', tag: 'V2', color: '#f2c230', x: 190, y: 150, pos: '4ᵉ espace intercostal gauche, au bord gauche du sternum.', leads: ['V2'] },
    { id: 'V3', name: 'V3', tag: 'V3', color: '#2e9e5b', x: 204, y: 161, pos: 'À mi-distance entre V2 et V4.', leads: ['V3'] },
    { id: 'V4', name: 'V4', tag: 'V4', color: '#8a5a33', x: 217, y: 171, pos: '5ᵉ espace intercostal gauche, sur la ligne médio-claviculaire.', leads: ['V4'] },
    { id: 'V5', name: 'V5', tag: 'V5', color: '#1c1c1c', x: 237, y: 172, pos: 'Même horizontale que V4, sur la ligne axillaire antérieure.', leads: ['V5'] },
    { id: 'V6', name: 'V6', tag: 'V6', color: '#7b4bc4', x: 254, y: 173, pos: 'Même horizontale que V4, sur la ligne axillaire moyenne. Le bras du patient est écarté pour la poser : sur le modèle 3D, bras le long du corps, V6 se trouve sous le bras.', leads: ['V6'] }
  ];
  const LEAD_INFO = {
    I: 'DI = bras gauche − bras droit. Regarde la paroi latérale haute, axe 0°.',
    II: 'DII = jambe gauche − bras droit. Axe +60°, la plus proche de l’axe normal : idéale pour le rythme.',
    III: 'DIII = jambe gauche − bras gauche. Axe +120°, paroi inférieure. Loi d’Einthoven : DII = DI + DIII.',
    aVR: 'aVR : bras droit contre la moyenne des deux autres. Axe −150°, regarde la cavité : normalement tout négatif.',
    aVL: 'aVL : bras gauche. Axe −30°, paroi latérale haute.',
    aVF: 'aVF : jambe gauche. Axe +90°, paroi inférieure.',
    V1: 'V1 : en regard du ventricule droit et du septum. Normalement rS.',
    V2: 'V2 : septum. Petite r, grande S.',
    V3: 'V3 : paroi antérieure. Zone de transition (R ≈ S).',
    V4: 'V4 : pointe (apex). R dominante.',
    V5: 'V5 : paroi latérale basse. qR.',
    V6: 'V6 : paroi latérale basse. qR, petite S.'
  };

  const beatSubs = [];
  // t : temps du signal ; s : position du papier (mm), qui avance à la vitesse choisie. On démarre avec 12 s déjà imprimées.
  const st = { rid: 'rsn', lead: 1, speed: 25, gain: 10, filter: true, sound: false, artef: false, run: true, swap: false, t: 12, s: 300 };
  // le papier garde ce qui a été imprimé : segments { s0, t0, speed, gain, lead, head, sub }
  let segs = [{ s0: 0, t0: 0, speed: 25, gain: 10, lead: 1, head: '', sub: '' }];
  let buf = null, qrsTimes = [], cals = [], printLabels = [], audio = null, lastBeat = -1, last = 0;
  let mon, strip, els = {}, chatBox = null;
  // le patient 3D (js/patient3d.js) écoute ces changements et peut sélectionner une électrode
  const subs = [];
  const pstate = { sel: 'V1', lit: [], lead: 'II', swap: false };
  const emit = () => subs.forEach(f => f(pstate));

  function build() {
    const c = LIB.byId(st.rid);
    const spec = c.spec(11);
    spec.duration = (st.rid === 'tdp') ? 10 : 30;
    if (c.id === 'tdp' || c.id === 'fv' || c.id === 'asystolie') spec.duration = 10;
    spec.bg = (spec.bg || []).slice();
    if (!st.filter) spec.bg.push({ kind: 'mains', amp: 0.06 });
    if (st.artef) spec.bg.push({ kind: 'tremor', amp: 0.08 }, { kind: 'wander', amp: 0.18 });
    spec.armSwap = st.swap || spec.armSwap;
    buf = E.render(spec);
    qrsTimes = buf.events.filter(e => e.type === 'QRS' && e.t >= 0).map(e => e.t);
    const cn = document.getElementById('monCase'); if (cn) cn.textContent = c.title;
    if (els.view) addLabel(true);
    // mesures automatiques de l'appareil (comme un vrai électrocardiographe), sur le cycle représentatif
    if (els.meas) {
      const m = E.metrics(buf), v = x => (x == null ? '---' : x), ax = x => (x == null ? '---' : (x > 0 ? '+' : '') + x + '°');
      els.meas.innerHTML = m ? `PR ${v(m.pr)}  QRS ${v(m.qrs)}  QT/QTc ${v(m.qt)}/${v(m.qtc)} ms<br>Axes P ${ax(m.axP)}  QRS ${ax(m.axQRS)}  T ${ax(m.axT)}` : '';
    }
    if (chatBox) chatBox.refresh();
  }
  const D = () => buf.duration;
  function sample(lead, t) {
    const d = D(); let tt = ((t % d) + d) % d;
    const i = Math.floor(tt * buf.fs);
    let v = buf.leads[lead][i] || 0;
    for (const c of cals) if (t >= c && t < c + 0.2) v += 1;
    return v;
  }

  /* ---------- écran : 12 dérivations simultanées (3 × 4) + bande de rythme, comme un électrocardiographe moderne ---------- */
  const SCREEN = [['I', 'aVR', 'V1', 'V4'], ['II', 'aVL', 'V2', 'V5'], ['III', 'aVF', 'V3', 'V6']];
  function drawMonitor() {
    const cv = mon, dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.fillStyle = css('--screen'); x.fillRect(0, 0, W, H);
    const rows = SCREEN.length + 1, rowH = H / rows, calW = 12, colW = (W - calW) / 4;
    // quadrillage discret de l'écran (grands carreaux de 5 mm à l'échelle de l'affichage)
    const cellSpan = 62.5 / st.speed, pps = colW / cellSpan, mm = pps / st.speed;
    x.strokeStyle = 'rgba(120, 255, 190, 0.07)'; x.lineWidth = 1;
    for (let gx = calW; gx < W; gx += mm * 5) { x.beginPath(); x.moveTo(Math.round(gx) + 0.5, 0); x.lineTo(Math.round(gx) + 0.5, H); x.stroke(); }
    for (let gy = 0; gy < H; gy += mm * 5) { x.beginPath(); x.moveTo(0, Math.round(gy) + 0.5); x.lineTo(W, Math.round(gy) + 0.5); x.stroke(); }
    const k = mm * st.gain;                                   // px par mV
    const sel = LEADS[st.lead];
    const trace = (lead, x0, w, span, mid, bright) => {
      const xNow = ((st.t % span) / span) * w, rate = w / span;
      x.strokeStyle = bright ? css('--screen-trace') : 'rgba(82, 240, 162, 0.78)'; x.lineWidth = bright ? 1.8 : 1.2;
      x.beginPath(); let pen = false;
      for (let px = 0; px < w; px++) {
        if (px > xNow && px < xNow + 10) { pen = false; continue; }      // barre d'effacement du balayage
        const t = px <= xNow ? st.t - (xNow - px) / rate : st.t - (xNow + w - px) / rate;
        if (t < 0) { pen = false; continue; }
        const y = mid - sample(lead, t) * k;
        if (!pen) { x.moveTo(x0 + px, y); pen = true; } else x.lineTo(x0 + px, y);
      }
      x.stroke();
      return xNow;
    };
    const tag = (txt, tx, ty, on) => {
      x.font = `700 11px ${css('--font-data')}`;
      const tw = x.measureText(txt).width + 8;
      if (on) { x.fillStyle = css('--mark'); x.fillRect(tx - 3, ty - 11, tw, 15); x.fillStyle = css('--on-mark'); }
      else x.fillStyle = 'rgba(201, 255, 228, 0.85)';
      x.fillText(txt, tx + 1, ty);
    };
    const cal = (y0, mid) => {                                 // créneau d'étalonnage 1 mV en début de ligne
      x.strokeStyle = 'rgba(201, 255, 228, 0.6)'; x.lineWidth = 1;
      x.beginPath(); x.moveTo(1, mid); x.lineTo(3, mid); x.lineTo(3, mid - k); x.lineTo(9, mid - k); x.lineTo(9, mid); x.lineTo(calW, mid); x.stroke();
    };
    SCREEN.forEach((row, r) => {
      const mid = rowH * r + rowH * 0.6;
      cal(rowH * r, mid);
      row.forEach((lead, c) => {
        const x0 = calW + c * colW;
        trace(lead, x0, colW, cellSpan, mid, lead === sel);
        if (c) { x.strokeStyle = 'rgba(201, 255, 228, 0.25)'; x.beginPath(); x.moveTo(Math.round(x0) + 0.5, rowH * r + 6); x.lineTo(Math.round(x0) + 0.5, rowH * r + 16); x.stroke(); }
        tag(label(lead), x0 + 5, rowH * r + 14, lead === sel);
      });
    });
    // bande de rythme : la dérivation choisie au sélecteur, sur toute la largeur
    const rMid = rowH * SCREEN.length + rowH * 0.6, rSpan = 250 / st.speed;
    x.strokeStyle = 'rgba(201, 255, 228, 0.22)'; x.beginPath(); x.moveTo(0, Math.round(rowH * SCREEN.length) + 0.5); x.lineTo(W, Math.round(rowH * SCREEN.length) + 0.5); x.stroke();
    cal(rowH * SCREEN.length, rMid);
    const xr = trace(sel, calW, W - calW, rSpan, rMid, true);
    tag(label(sel) + ' · rythme', calW + 5, rowH * SCREEN.length + 14, true);
    x.fillStyle = css('--screen-trace');
    x.beginPath(); x.arc(calW + xr, rMid - sample(sel, st.t) * k, 2.6, 0, 7); x.fill();
  }

  /* ---------- imprimante thermique : le papier avance, chaque segment garde sa dérivation et ses réglages ---------- */
  function drawStrip() {
    const cv = strip, dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const k = H / 40, head = W - 10;                              // 40 mm de papier en hauteur
    const sNow = st.s, sLeft = sNow - head / k;
    x.fillStyle = css('--paper'); x.fillRect(0, 0, W, H);
    for (let m = Math.floor(sLeft); m <= sNow; m++) {
      const px = Math.round(head - (sNow - m) * k) + 0.5;
      x.strokeStyle = m % 5 ? css('--grid-minor') : css('--grid-major'); x.lineWidth = m % 5 ? 0.5 : 1;
      x.beginPath(); x.moveTo(px, 0); x.lineTo(px, H); x.stroke();
    }
    for (let m = 0; m <= 40; m++) {
      x.strokeStyle = m % 5 ? css('--grid-minor') : css('--grid-major'); x.lineWidth = m % 5 ? 0.5 : 1;
      x.beginPath(); x.moveTo(0, Math.round(m * k) + 0.5); x.lineTo(head, Math.round(m * k) + 0.5); x.stroke();
    }
    const mid = 25 * k;
    x.strokeStyle = css('--trace'); x.lineWidth = 1.4; x.lineJoin = 'round';
    x.beginPath();
    let pen = false, si = 0;
    while (si < segs.length - 1 && segs[si + 1].s0 <= sLeft) si++;
    for (let px = 0; px <= head; px++) {
      const sp = sLeft + px / k;
      while (si < segs.length - 1 && segs[si + 1].s0 <= sp) { si++; pen = false; }
      const g = segs[si];
      if (sp < 0) { pen = false; continue; }
      const ds = sp - g.s0, calMm = 5;                            // créneau d'étalonnage de 1 mV en tête de segment
      let v;
      if (g.head !== '' && ds < calMm) v = ds > 1 && ds < calMm - 1 ? 1 : 0;
      else v = sample(LEADS[g.lead], g.t0 + (ds - (g.head !== '' ? calMm : 0)) / g.speed);
      const y = mid - v * g.gain * k;
      if (!pen) { x.moveTo(px, y); pen = true; } else x.lineTo(px, y);
    }
    x.stroke();
    // texte imprimé en tête de chaque segment : patient / heure en haut, dérivation et réglages juste dessous
    x.fillStyle = css('--trace');
    segs.forEach(g => {
      const px = head - (sNow - g.s0) * k;
      if (px < -260 || px > head - 4 || !g.head) return;
      x.font = `700 11px ${css('--font-data')}`; x.fillText(g.head, px + 3, 12);
      if (g.sub) { x.font = `500 10.5px ${css('--font-data')}`; x.fillText(g.sub, px + 3, 25); }
    });
    // papier qui sort de la fente : léger ombrage près de la tête d'impression
    const sh = x.createLinearGradient(head - 40, 0, head, 0);
    sh.addColorStop(0, 'rgba(14, 42, 71, 0)'); sh.addColorStop(1, 'rgba(14, 42, 71, 0.14)');
    x.fillStyle = sh; x.fillRect(head - 40, 0, 40, H);
    x.fillStyle = '#1d2428'; x.fillRect(head, 0, W - head, H);
    x.fillStyle = css('--mark'); x.fillRect(head - 1, 0, 2, H);
    segs = segs.filter((g, i) => i === segs.length - 1 || segs[i + 1].s0 > sLeft - 300);
  }
  // nouveau segment : changement de dérivation, de vitesse, d'amplitude ou de patient (avec étalonnage imprimé)
  function addLabel(patient) {
    const c = LIB.byId(st.rid), d = new Date();
    const head = `${label(LEADS[st.lead])}  ${st.speed} mm/s  ${st.gain} mm/mV  ${st.filter ? '0,05–40 Hz' : '0,05–150 Hz'}`;
    const sub = patient ? `${c.title} · ${d.toLocaleDateString('fr-FR')} ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : '';
    const last = segs[segs.length - 1];
    const g = { s0: st.s, t0: st.t, speed: st.speed, gain: st.gain, lead: st.lead, head, sub };
    if (last && st.s - last.s0 < 8) { Object.assign(last, g, { s0: last.s0, t0: last.t0, sub: sub || last.sub }); return; }
    segs.push(g);
  }

  /* ---------- touche « Imprimer » : la feuille ECG 12 dérivations sort de l'imprimante ---------- */
  let printPaper = null;
  function printECG() {
    const box = document.getElementById('printout'), c = LIB.byId(st.rid), d = new Date();
    box.hidden = false;
    if (!printPaper) printPaper = new root.Paper(document.getElementById('printPaper'), { layout: '12' });
    printPaper.speed = st.speed; printPaper.gain = st.gain; printPaper.annot = false;
    document.getElementById('ptHead').innerHTML = `<div><p class="pt-title">${c.title}</p>
      <p class="pt-meta">Patient simulé · ${d.toLocaleDateString('fr-FR')} ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · CARDIO·12${st.swap ? ' · électrodes des bras inversées' : ''}${st.artef ? ' · artéfacts' : ''}</p></div>
      <button class="btn ghost" type="button" id="ptClose">Ranger la feuille</button>`;
    document.getElementById('ptClose').addEventListener('click', () => { box.hidden = true; });
    printPaper.set(buf, []);
    const gs = root.gsap, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (gs && !calm) gs.fromTo(box, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.1, ease: 'power2.out', clearProps: 'clipPath' });
    box.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' });
  }

  /* ---------- plaque de dérivation : axe (− vers +) dans le plan frontal ou horizontal ---------- */
  const POLES = { I: 'Bras gauche + · bras droit −', II: 'Jambe gauche + · bras droit −', III: 'Jambe gauche + · bras gauche −',
    aVR: 'Bras droit + · moyenne des 2 autres membres −', aVL: 'Bras gauche + · moyenne des 2 autres membres −', aVF: 'Jambe gauche + · moyenne des 2 bras −' };
  function leadPlate(lead) {
    const limb = lead in E.FRONTAL_ANGLE, R = 40, c = 50, rad = d => d * Math.PI / 180;
    let svg = `<circle cx="${c}" cy="${c}" r="${R}" class="ld-ring"/>`;
    if (limb) {
      Object.entries(E.FRONTAL_ANGLE).forEach(([l, a]) => {
        const x = c + Math.cos(rad(a)) * R, y = c + Math.sin(rad(a)) * R, on = l === lead;
        svg += `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" class="ld-ax${on ? ' on' : ''}"/>`;
        if (!on) svg += `<text x="${c + Math.cos(rad(a)) * (R + 7)}" y="${c + Math.sin(rad(a)) * (R + 7)}" class="ld-t">${label(l)}</text>`;
      });
      const a = E.FRONTAL_ANGLE[lead], bip = !/^aV/.test(lead);
      const x0 = bip ? c - Math.cos(rad(a)) * R : c, y0 = bip ? c - Math.sin(rad(a)) * R : c;
      svg += `<line x1="${x0}" y1="${y0}" x2="${c + Math.cos(rad(a)) * (R - 4)}" y2="${c + Math.sin(rad(a)) * (R - 4)}" class="ld-arrow-u"/><line x1="${x0}" y1="${y0}" x2="${c + Math.cos(rad(a)) * (R - 4)}" y2="${c + Math.sin(rad(a)) * (R - 4)}" class="ld-arrow" marker-end="url(#ldHead)"/>`;
      svg += `<text x="${c + Math.cos(rad(a)) * (R + 8)}" y="${c + Math.sin(rad(a)) * (R + 8)}" class="ld-t on">+</text>`;
      if (bip) svg += `<text x="${c - Math.cos(rad(a)) * (R + 8)}" y="${c - Math.sin(rad(a)) * (R + 8)}" class="ld-t on">−</text>`;
    } else {
      // plan horizontal vu d'en haut : l'avant du thorax en bas, la gauche du patient à droite
      Object.entries(E.HORIZ_ANGLE).forEach(([l, a]) => {
        const x = c + Math.cos(rad(a)) * R, y = c + Math.sin(rad(a)) * R, on = l === lead;
        svg += `<circle cx="${x}" cy="${y}" r="${on ? 5 : 3.5}" class="ld-v${on ? ' on' : ''}"/>`;
        if (!on) svg += `<text x="${c + Math.cos(rad(a)) * (R - 11)}" y="${c + Math.sin(rad(a)) * (R - 11)}" class="ld-t">${l}</text>`;
      });
      const a = E.HORIZ_ANGLE[lead];
      svg += `<line x1="${c}" y1="${c}" x2="${c + Math.cos(rad(a)) * (R - 7)}" y2="${c + Math.sin(rad(a)) * (R - 7)}" class="ld-arrow-u"/><line x1="${c}" y1="${c}" x2="${c + Math.cos(rad(a)) * (R - 7)}" y2="${c + Math.sin(rad(a)) * (R - 7)}" class="ld-arrow" marker-end="url(#ldHead)"/>`;
      svg += `<text x="${c}" y="${c - R + 12}" class="ld-t">dos</text>`;
    }
    svg += `<circle cx="${c}" cy="${c}" r="3" class="ld-o"/>`;
    const plane = limb ? 'Plan frontal' : 'Plan horizontal (vu d’en haut)';
    const poles = limb ? POLES[lead] : `Électrode ${lead} + · borne centrale de Wilson −`;
    return `<svg viewBox="-8 -8 116 116" class="ld-dia" aria-hidden="true"><defs><marker id="ldHead" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 z" class="ld-head"/></marker></defs>${svg}</svg>
      <div class="ld-txt"><p class="ld-name">${label(lead)} <span>${plane}</span></p><p class="ld-poles">${poles}</p><p>${LEAD_INFO[lead]}</p></div>`;
  }

  /* ---------- fréquence, bips ---------- */
  function hud() {
    const d = D(), tt = ((st.t % d) + d) % d, loops = Math.floor(st.t / d);
    const abs = qrsTimes.map(q => q + loops * d).concat(qrsTimes.map(q => q + (loops - 1) * d)).filter(q => q <= st.t).sort((a, b) => a - b);
    const recent = abs.slice(-4);
    let hr = '---';
    if (recent.length >= 2 && st.t - recent[recent.length - 1] < 2.6) {
      const rr = (recent[recent.length - 1] - recent[0]) / (recent.length - 1);
      hr = Math.round(60 / rr);
    }
    els.hr.textContent = hr;
    const ck = document.getElementById('monClock');
    if (ck) { const d = new Date(); ck.textContent = d.toLocaleDateString('fr-FR') + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
    const lastQ = recent[recent.length - 1];
    if (lastQ != null && lastQ !== lastBeat && st.t - lastQ < 0.15) {
      lastBeat = lastQ;
      els.heart.classList.remove('beat'); void els.heart.offsetWidth; els.heart.classList.add('beat');
      if (st.sound && audio) beep();
      beatSubs.forEach(f => f(lastQ));
      if (st.hsound && root.HeartSound) {
        const q = buf.events.find(e => e.type === 'QRS' && Math.abs(e.t - (((lastQ % D()) + D()) % D())) < 0.01);
        const early = q && q.rr < 0.55 && /pvc|vt/.test(q.m);
        root.HeartSound.beatNow(early ? 0 : (q ? q.tPeak + ((q.morph && q.morph.tEnd) || 0.075) - q.t : 0.38), early ? 0.5 : 1);
      }
    }
    void tt;
  }
  function beep() {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 960; g.gain.value = 0.0001;
    o.connect(g); g.connect(audio.destination);
    const n = audio.currentTime;
    g.gain.exponentialRampToValueAtTime(0.12, n + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, n + 0.09);
    o.start(n); o.stop(n + 0.1);
  }

  function loop(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
    if (st.run && !document.hidden && els.view && !els.view.hidden) { st.t += dt; st.s += dt * st.speed; }
    if (els.view && !els.view.hidden) { drawMonitor(); drawStrip(); hud(); }
    requestAnimationFrame(loop);
  }

  /* ---------- sélecteur rotatif ---------- */
  function drawKnob() {
    const svg = els.knob, n = LEADS.length;
    const ang = i => -150 + i * (300 / (n - 1));
    let h = '';
    LEADS.forEach((l, i) => {
      const a = (ang(i) - 90) * Math.PI / 180;
      const lx = 100 + Math.cos(a) * 84, ly = 100 + Math.sin(a) * 84;
      const tx = 100 + Math.cos(a) * 64, ty = 100 + Math.sin(a) * 64;
      h += `<line x1="${tx}" y1="${ty}" x2="${100 + Math.cos(a) * 70}" y2="${100 + Math.sin(a) * 70}" class="kn-tick"/>`;
      h += `<text x="${lx}" y="${ly}" class="kn-lab${i === st.lead ? ' on' : ''}" data-i="${i}" text-anchor="middle" dominant-baseline="central">${label(l)}</text>`;
    });
    h += `<g class="kn-cap" style="transform:rotate(${ang(st.lead)}deg)"><circle cx="100" cy="100" r="50" class="kn-body"/><circle cx="100" cy="100" r="40" class="kn-face"/><rect x="97" y="56" width="6" height="26" rx="3" class="kn-ptr"/></g>`;
    svg.innerHTML = h;
  }
  function setLead(i, quiet) {
    st.lead = (i + LEADS.length) % LEADS.length;
    drawKnob(); addLabel();
    els.leadInfo.innerHTML = leadPlate(LEADS[st.lead]);
    if (!quiet) highlightLead(LEADS[st.lead]);
    pstate.lead = LEADS[st.lead]; emit();
  }

  /* ---------- patient ---------- */
  function elecPos(e) {
    if (!st.swap) return e;
    if (e.id === 'R') return Object.assign({}, e, { x: 294, y: 282 });
    if (e.id === 'L') return Object.assign({}, e, { x: 66, y: 282 });
    return e;
  }
  function drawPatient() {
    const box = { x: 14, y: 196 };
    let wires = '', dots = '';
    ELEC.forEach((e0, i) => {
      const e = elecPos(e0);
      const sx = box.x + 40, sy = box.y + 8 + i * 4.4;
      const c1x = sx + 40 + (e.x - sx) * 0.3, c1y = sy, c2x = e.x - 10, c2y = e.y + (e.y > sy ? -40 : 30);
      wires += `<path d="M${sx} ${sy} C${c1x} ${c1y} ${c2x} ${c2y} ${e.x} ${e.y}" class="wire" stroke="${e.color}" data-id="${e.id}"/>`;
      const lx = e.id[0] === 'V' ? e.x : (e.x < 180 ? e.x - 16 : e.x + 16);
      const ly = e.id[0] === 'V' ? e.y + (i % 2 ? 19 : -14) : e.y;
      dots += `<g class="elec" data-id="${e.id}" tabindex="0" role="button" aria-label="Électrode ${e.name}">
        <circle cx="${e.x}" cy="${e.y}" r="11" class="elec-hit"/>
        <circle cx="${e.x}" cy="${e.y}" r="7.5" fill="${e.color}" class="elec-dot"/>
        <text x="${lx}" y="${ly}" class="elec-lab" text-anchor="middle" dominant-baseline="central">${e.tag}</text></g>`;
    });
    els.patient.innerHTML = `
      <path d="M0 214 C 8 214, 6 214, 14 214" class="trunk"/>
      <g class="body">
        <circle cx="180" cy="48" r="27"/>
        <rect x="168" y="70" width="24" height="22" rx="6"/>
        <path d="M100 104 Q80 150 74 212 L66 286" class="limb"/>
        <path d="M260 104 Q280 150 286 212 L294 286" class="limb"/>
        <path d="M142 296 L134 436" class="limb leg"/>
        <path d="M218 296 L226 436" class="limb leg"/>
        <path d="M118 92 Q180 80 242 92 L262 112 Q270 190 254 302 L106 302 Q90 190 98 112 Z"/>
      </g>
      <g class="anat">
        <path d="M180 98 L180 178"/><path d="M126 100 Q152 110 176 100"/><path d="M184 100 Q208 110 234 100"/>
        <path d="M120 150 Q180 138 248 152" class="ics"/><path d="M118 168 Q190 160 258 170" class="ics"/>
        <path d="M217 104 L217 196" class="mcl"/>
        <text x="122" y="146" class="anat-lab">4ᵉ EIC</text><text x="120" y="180" class="anat-lab">5ᵉ EIC</text>
      </g>
      <rect x="${box.x}" y="${box.y}" width="40" height="52" rx="6" class="jbox"/>
      <text x="${box.x + 20}" y="${box.y + 64}" class="anat-lab" text-anchor="middle">câble</text>
      ${wires}${dots}`;
    els.patient.querySelectorAll('.elec').forEach(g => {
      const go = () => selectElec(g.dataset.id);
      g.addEventListener('click', go);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  }
  function selectElec(id) {
    const e = ELEC.find(x => x.id === id);
    els.patient.querySelectorAll('.elec').forEach(g => g.classList.toggle('sel', g.dataset.id === id));
    els.patient.querySelectorAll('.wire').forEach(w => w.classList.toggle('sel', w.dataset.id === id));
    const leads = e.leads.length ? e.leads.map(l => `<span class="chip">${label(l)}</span>`).join('') : '<span class="chip ghost">aucune</span>';
    els.card.innerHTML = `<div class="ec-head"><span class="ec-dot" style="background:${e.color}"></span><b>${e.name}</b></div>
      <p>${e.pos}</p><p class="ec-leads"><span>Dérivations&nbsp;:</span> ${leads}</p>`;
    if (id[0] === 'V') setLead(LEADS.indexOf(id), true);
    pstate.sel = id; emit();
  }
  function highlightLead(lead) {
    const ids = ELEC.filter(e => e.leads.includes(lead)).map(e => e.id);
    els.patient.querySelectorAll('.elec').forEach(g => g.classList.toggle('lit', ids.includes(g.dataset.id)));
    pstate.lit = ids; emit();
  }

  function seg(host, key, after) {
    host.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      host.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      st[key] = +b.dataset.v; addLabel(); meta(); after && after();
    }));
  }
  function meta() { els.meta.textContent = `${st.speed} mm/s · ${st.gain} mm/mV · ${st.filter ? 'Filtre 50 Hz' : 'Sans filtre'}${st.swap ? ' · bras inversés' : ''}`; }
  function toggle(btn, key, after) {
    btn.addEventListener('click', () => { st[key] = !st[key]; btn.setAttribute('aria-pressed', st[key]); after && after(); meta(); });
  }

  function init() {
    els = {
      view: document.getElementById('view-machine'), knob: document.getElementById('knob'), hr: document.getElementById('monHR'),
      heart: document.getElementById('monHeart'), meta: document.getElementById('monMeta'), patient: document.getElementById('patientSvg'),
      card: document.getElementById('elecCard'), leadInfo: document.getElementById('leadInfo'), rhythm: document.getElementById('mRhythm'),
      swapNote: document.getElementById('swapNote')
    };
    mon = document.getElementById('mon'); strip = document.getElementById('strip');
    els.meas = document.createElement('div'); els.meas.className = 'hud-meas';
    els.meta.after(els.meas);
    LIB.CATS.forEach(cat => {
      const og = document.createElement('optgroup'); og.label = cat.label;
      LIB.CASES.filter(c => c.cat === cat.id).forEach(c => { const o = new Option(c.title, c.id); og.append(o); });
      els.rhythm.append(og);
    });
    els.rhythm.value = st.rid;
    els.rhythm.addEventListener('change', () => { st.rid = els.rhythm.value; build(); });
    els.knob.addEventListener('click', e => {
      const t = e.target.closest('[data-i]');
      setLead(t ? +t.dataset.i : st.lead + 1);
    });
    els.knob.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setLead(st.lead + 1); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setLead(st.lead - 1); }
    });
    seg(document.getElementById('spd'), 'speed');
    seg(document.getElementById('gain'), 'gain');
    toggle(document.getElementById('kFilter'), 'filter', build);
    toggle(document.getElementById('kArtef'), 'artef', build);
    toggle(document.getElementById('kRun'), 'run', () => { document.getElementById('kRun').textContent = st.run ? 'Pause' : 'Marche'; });
    toggle(document.getElementById('kSound'), 'sound', () => {
      if (st.sound && !audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audio = null; } }
      if (audio && audio.state === 'suspended') audio.resume();
    });
    const hs = document.getElementById('kHeartSound');
    // le navigateur n'autorise le son qu'après un geste : on ouvre le contexte audio au clic
    if (hs) toggle(hs, 'hsound', () => { if (st.hsound && root.HeartSound) root.HeartSound.unlock(); });
    toggle(document.getElementById('kSwap'), 'swap', () => {
      build(); drawPatient();
      pstate.swap = st.swap; emit();
      els.swapNote.hidden = !st.swap;
      if (st.swap) setLead(0);
    });
    document.getElementById('kCal').addEventListener('click', () => cals.push(st.t + 0.05));
    document.getElementById('kPrint').addEventListener('click', printECG);
    build(); drawKnob(); drawPatient(); setLead(1, true); selectElec('V1'); setLead(1, true); meta();
    highlightLead('II');
    requestAnimationFrame(loop);
    setup3D();
    if (root.Chat) chatBox = root.Chat.attach(strip, () => root.Chat.forCase(LIB.byId(st.rid), {
      extra: `Vue : appareil ECG simulé (moniteur + papier), dérivation affichée ${LEADS[st.lead] || 'II'}, ${st.speed} mm/s, ${st.gain} mm/mV`
        + (st.swap ? ', électrodes des bras inversées' : '') + (st.artef ? ', artéfacts activés' : '') + (st.filter ? '' : ', filtre 50 Hz désactivé') + '.'
    }), {
      anchor: document.getElementById('printout'),
      data: () => ({ data: buf, speed: st.speed, gain: st.gain, shown: `appareil, dérivation ${LEADS[st.lead] || 'II'} au moniteur (analyse des 10 premières secondes de l’enregistrement en boucle)` })
    });
  }
  // patient 3D (module three.js) par défaut ; le schéma reste disponible et sert de repli
  function setup3D() {
    const box = document.getElementById('patient3dBox'), seg = document.getElementById('pView'), svg = els.patient;
    const show = three => {
      seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.v === '3d') === three));
      box.hidden = !three; svg.toggleAttribute('hidden', three); // attribut : .hidden n'existe pas sur un SVG
    };
    const make = () => { if (!box.firstChild && root.Patient3D) root.Patient3D.create(box, root.Machine); };
    if (root.Patient3D) make(); else window.addEventListener('patient3d:ready', make, { once: true });
    box.addEventListener('p3d:fail', () => show(false));
    seg.addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(b.dataset.v === '3d'); });
  }
  root.Machine = {
    init, ELEC,
    subscribe(f) { subs.push(f); f(pstate); },
    select(id) { selectElec(id); if (id[0] !== 'V') { const l = ELEC.find(e => e.id === id).leads[0]; if (l) { setLead(LEADS.indexOf(l), true); highlightLead(l); } } },
    onBeat(f) { beatSubs.push(f); },
    load(id) { st.rid = id; els.rhythm.value = id; build(); }
  };
})(window);
