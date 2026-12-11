/* Navigation entre ateliers (les ailes de l'hôpital), liens vers l'atlas, redessin au changement de thème.
   Moment signature (GSAP) : en entrant dans une aile, sa plaque se peint de gauche à droite dans la couleur de l'aile,
   puis son contenu se pose ; la plaque fléchée en bas de chaque atelier mène à l'aile suivante. */
(function () {
  'use strict';
  const VIEWS = ['machine', 'modele', 'methode', 'atlas', 'quiz', 'supra', 'cas'];
  const NAMES = { machine: 'La machine', modele: 'Du cœur au tracé', methode: 'Méthode de lecture', atlas: 'Atlas des tracés', quiz: 'Entraînement', supra: 'Supraventriculaire', cas: 'Cas cliniques' };
  const NEXT_WHY = { machine: 'Voir d’où vient chaque onde', modele: 'Lire un tracé dans l’ordre', methode: 'Appliquer la méthode aux 66 tracés', atlas: 'Se tester sur des tracés inconnus', quiz: 'Approfondir les tachycardies', supra: 'Passer au lit du patient', cas: 'Revenir à l’appareil' };
  const inited = {};
  const gsap = window.gsap;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = null;

  // plaque fléchée vers l'aile suivante, à la fin de chaque atelier
  VIEWS.forEach((v, i) => {
    const n = VIEWS[(i + 1) % VIEWS.length];
    const a = document.createElement('a');
    a.className = 'next-plate'; a.href = '#' + n;
    a.style.setProperty('--nc', `var(--w-${n})`);
    a.innerHTML = `<span><small>${NEXT_WHY[v]}</small>Atelier ${VIEWS.indexOf(n) + 1} · ${NAMES[n]}</span><svg viewBox="0 0 34 34" aria-hidden="true"><path d="M5 17h22M18 8l9 9-9 9"/></svg>`;
    document.querySelector('#view-' + v + ' > .wrap').append(a);
  });

  function enter(v) {
    if (!gsap || calm()) return;
    const view = document.getElementById('view-' + v), plate = view.querySelector('.wing-plate');
    if (!plate) return;
    const parts = plate.querySelectorAll('.wp-tile, .wp-text > *');
    gsap.killTweensOf([plate, parts]);
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.fromTo(plate, { clipPath: 'inset(0 100% 0 0 round 6px)' }, { clipPath: 'inset(0 0% 0 0 round 6px)', duration: 0.7, ease: 'expo.inOut', clearProps: 'clipPath' })
      .fromTo(parts, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.55, stagger: 0.06, clearProps: 'transform,opacity,visibility' }, '-=0.32');
  }

  // indicateur « vous êtes ici » : une plaque de la couleur de l'aile qui glisse jusqu'à l'onglet choisi
  const ind = document.createElement('span');
  ind.className = 'tab-ind'; ind.setAttribute('aria-hidden', 'true');
  if (gsap && window.Flip) gsap.registerPlugin(window.Flip);
  function moveIndicator(v) {
    const tab = document.querySelector(`.tabs a[data-view="${v}"]`);
    if (!tab || ind.parentElement === tab) return;
    const nav = tab.parentElement;
    if (gsap && window.Flip && ind.parentElement && !calm()) {
      const state = window.Flip.getState(ind, { props: 'backgroundColor' });
      tab.append(ind);
      window.Flip.from(state, { duration: 0.5, ease: 'expo.out' });
    } else tab.append(ind);
    if (nav.scrollWidth > nav.clientWidth + 2) nav.scrollTo({ left: tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2, behavior: calm() ? 'auto' : 'smooth' });
  }

  function show(v) {
    if (!VIEWS.includes(v)) v = 'machine';
    VIEWS.forEach(id => { document.getElementById('view-' + id).hidden = id !== v; });
    document.querySelectorAll('.tabs a').forEach(a => a.setAttribute('aria-current', a.dataset.view === v ? 'page' : 'false'));
    document.body.dataset.wing = v;
    if (!inited[v]) {
      inited[v] = true;
      if (v === 'modele') window.Heart.init();
      if (v === 'methode') window.Method.init();
      if (v === 'supra') window.Supra.init();
      if (v === 'cas') window.Clinic.init();
      if (v === 'atlas' || v === 'quiz') { if (!inited.lib) { inited.lib = true; window.Atlas.init(); } }
    }
    moveIndicator(v);
    if (current !== v) enter(v);
    current = v;
    redraw();
  }
  function redraw() {
    window.Method && inited.methode && window.Method.redraw();
    window.Atlas && inited.lib && window.Atlas.redraw();
    window.Heart && inited.modele && window.Heart.refresh();
    window.Supra && inited.supra && window.Supra.redraw();
    window.Clinic && inited.cas && window.Clinic.redraw();
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-case]');
    if (!a) return;
    e.preventDefault();
    if (!inited.lib) { inited.lib = true; window.Atlas.init(); }
    window.Atlas.open(a.dataset.case);
    if (location.hash === '#atlas') show('atlas'); else location.hash = 'atlas';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  window.addEventListener('hashchange', () => { show(location.hash.slice(1)); window.scrollTo({ top: 0 }); });

  window.Machine.init();
  inited.machine = true;
  show(location.hash.slice(1) || 'machine');
})();
