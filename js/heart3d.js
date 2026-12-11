/* Cœur 3D (three.js) synchronisé avec le cycle de l'atelier 2.
   Le modèle anatomique (assets/heart/heart.glb, voir assets/heart/LICENSE.md) est normalisé dans un repère fixe :
   x = gauche du patient, y = haut, z = avant. Chaque sommet reçoit un temps d'activation calculé à partir de la géométrie
   (oreillettes : depuis le nœud sinusal ; ventricules : de la pointe vers les bases), puis un shader colore l'onde de
   dépolarisation, son front, la repolarisation, et contracte le muscle (systole auriculaire puis ventriculaire).
   Le système de conduction est dessiné en tubes ; les plaques jaunes (signalétique) pointent la structure active. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const MODEL = 'assets/heart/heart.glb';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, t) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

/* Repères anatomiques dans le repère du modèle BodyParts3D (x = gauche du patient, y = haut, z = avant, cœur dans [-1, 1]).
   Positions déduites des structures du modèle : veine cave supérieure, valves, pointe. */
const ANAT = {
  apex: [0.54, -0.68, 0.53],
  base: [-0.1, -0.08, 0.1],          // centre de la base (anneaux valvulaires)
  sa: [-0.52, 0.47, 0.18],           // jonction veine cave supérieure / oreillette droite
  av: [-0.17, -0.1, 0.16],           // triangle de Koch, près de l'anneau tricuspide septal
  his: [-0.06, -0.15, 0.22],
  rbb: [[-0.06, -0.15, 0.22], [0.0, -0.42, 0.42], [0.22, -0.66, 0.55]],
  lbb: [[-0.06, -0.15, 0.22], [0.16, -0.36, 0.22], [0.44, -0.62, 0.44]],
  bach: [[-0.52, 0.47, 0.18], [-0.2, 0.38, 0.1], [0.25, 0.3, -0.05]],
  internodal: [[-0.52, 0.47, 0.18], [-0.52, 0.08, 0.32], [-0.17, -0.1, 0.16]],
  kent: [0.55, -0.12, 0.0],          // voie accessoire latérale gauche (anneau mitral)
  aCenter: [-0.25, 0.0, 0.1],
  vCenter: [0.12, -0.34, 0.3]
};
// temps (s) dans un cycle de 0,82 s, identiques à l'atelier 2 (js/heart.js)
const TIMES = { aStart: 0.02, aEnd: 0.11, vStart: 0.18, vEnd: 0.27, aRepol: [0.22, 0.30], vRepol: [0.40, 0.56] };
const PLATES = [
  { id: 'sa', label: 'Nœud sinusal', at: ANAT.sa, a: 0, b: 0.06 },
  { id: 'at', label: 'Oreillettes : onde P', at: [-0.6, 0.1, 0.45], a: 0.06, b: 0.13 },
  { id: 'av', label: 'Nœud AV : le PR', at: ANAT.av, a: 0.13, b: 0.18 },
  { id: 'his', label: 'Faisceau de His', at: ANAT.his, a: 0.175, b: 0.2 },
  { id: 'vent', label: 'Ventricules : QRS', at: [0.3, -0.45, 0.62], a: 0.2, b: 0.27 },
  { id: 'st', label: 'Plateau : segment ST', at: [0.35, -0.3, 0.6], a: 0.27, b: 0.4 },
  { id: 'rep', label: 'Repolarisation : onde T', at: [0.45, -0.55, 0.5], a: 0.4, b: 0.56 },
  { id: 'tp', label: 'Repos électrique : ligne TP', at: [0.2, -0.2, 0.62], a: 0.56, b: 1 }
];

const SHADER_HEAD = `
attribute float aAct;
attribute float aActR;
attribute float aActK;
attribute float aZone;
uniform float uTA;
uniform float uTV;
uniform vec3 uAC;
uniform vec3 uVC;
varying float vAct;
varying float vActR;
varying float vActK;
varying float vZone;
varying vec3 vP;
`;
/* État électrique transmis au shader :
   uTA / uTV : temps depuis le début de l'activation atriale / ventriculaire (+ décalage du cycle de référence) ;
   uRetro : activation atriale depuis le nœud AV (P rétrograde) ; uPre : ventricules activés depuis la voie accessoire ;
   uVK : étirement de l'activation ventriculaire (QRS large) ; uAF : fibrillation ; uFlut / uFlutPh : flutter (onde qui tourne). */
const U0 = () => ({ uTA: { value: 0 }, uTV: { value: 0 }, uRetro: { value: 0 }, uPre: { value: 0 }, uVK: { value: 1 }, uAF: { value: 0 }, uFlut: { value: 0 }, uFlutPh: { value: 0 }, uClock: { value: 0 } });

function makeMaterial(base) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: base, roughness: 0.42, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.35,
    sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ff9a8a')
  });
  mat.userData.uniforms = Object.assign(U0(), { uAC: { value: new THREE.Vector3(...ANAT.aCenter) }, uVC: { value: new THREE.Vector3(...ANAT.vCenter) } });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, mat.userData.uniforms);
    sh.vertexShader = SHADER_HEAD + sh.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vAct = aAct; vActR = aActR; vActK = aActK; vZone = aZone; vP = position;
      // contraction : systole auriculaire après la P, ventriculaire après le QRS
      float aSys = smoothstep(0.10, 0.16, uTA) * (1.0 - smoothstep(0.20, 0.32, uTA));
      float vSys = smoothstep(0.24, 0.32, uTV) * (1.0 - smoothstep(0.44, 0.60, uTV));
      // zones : 0 ventricule, 1 oreillette, 2 passif (gros vaisseaux), 3 suit les ventricules sans activité propre
      bool atr = aZone > 0.5 && aZone < 1.5, ven = aZone < 0.5 || aZone > 2.5;
      float squeeze = atr ? aSys * 0.06 : (ven ? vSys * 0.08 : 0.0);
      vec3 c = atr ? uAC : uVC;
      transformed = c + (transformed - c) * (1.0 - squeeze);
    `);
    sh.fragmentShader = `
      uniform float uTA; uniform float uTV; uniform float uRetro; uniform float uPre; uniform float uVK;
      uniform float uAF; uniform float uFlut; uniform float uFlutPh; uniform float uClock;
      varying float vAct; varying float vActR; varying float vActK; varying float vZone; varying vec3 vP;
    ` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      bool atr = vZone > 0.5 && vZone < 1.5;
      float act = atr ? mix(vAct, vActR, uRetro) : 0.18 + (mix(vAct, vActK, uPre) - 0.18) * uVK;
      float tt = atr ? uTA : uTV;
      // onde de dépolarisation : remplissage rouge vif, front clair, puis repolarisation (bleu)
      float since = tt - act;
      float on = step(0.0, since) * step(vAct, 5.0);
      float front = on * (1.0 - smoothstep(0.0, 0.012, since));
      float rep = atr ? smoothstep(0.22, 0.30, uTA) : smoothstep(0.40, 0.56, uTV);
      float depol = on * (1.0 - rep);
      if (atr && uAF > 0.5) {
        // fibrillation : des centaines de petits fronts désordonnés
        float n = sin(dot(vP, vec3(7.0, 5.0, 9.0)) + uClock * 11.0) * sin(dot(vP, vec3(-6.0, 8.0, 4.0)) - uClock * 7.3)
                + 0.5 * sin(dot(vP, vec3(4.0, -3.0, 7.0)) + uClock * 5.1);
        depol = smoothstep(0.0, 0.5, n) * 0.85; front = smoothstep(0.45, 0.7, n) * 0.35; rep = 0.0;
      } else if (atr && uFlut > 0.5) {
        // flutter : un front qui tourne autour de l'anneau tricuspide (un tour = une onde F)
        float ang = atan(vP.y + 0.05, vP.x + 0.35) / 6.2832 + 0.5;
        float d = fract(ang - uFlutPh);
        depol = (1.0 - smoothstep(0.0, 0.45, d)) * 0.9; front = 1.0 - smoothstep(0.0, 0.06, d); rep = 0.0;
      }
      totalEmissiveRadiance += vec3(0.85, 0.08, 0.16) * depol * 0.26 + vec3(1.0, 0.82, 0.4) * front * 1.4;
      totalEmissiveRadiance += vec3(0.15, 0.35, 0.95) * rep * on * (1.0 - smoothstep(0.0, 0.12, tt - (atr ? 0.26 : 0.5))) * 0.35;
    `);
  };
  return mat;
}

function create(host, opts = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'h3d';
  wrap.innerHTML = `<svg class="h3d-lines" aria-hidden="true"></svg><div class="h3d-plates" aria-hidden="true"></div>
    <div class="h3d-tools"><button type="button" data-k="labels" aria-pressed="true">Repères</button><button type="button" data-k="xray" aria-pressed="false">Transparence</button><button type="button" data-k="reset">Face</button></div>
    <p class="h3d-msg">Chargement du cœur 3D…</p>`;
  host.prepend(wrap);
  const msg = wrap.querySelector('.h3d-msg'), linesSvg = wrap.querySelector('.h3d-lines'), platesBox = wrap.querySelector('.h3d-plates');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  wrap.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Cœur 3D : faites-le tourner avec le doigt ou la souris');
  renderer.domElement.setAttribute('role', 'img');

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight('#fff4ee', 1.9); key.position.set(2.5, 3, 4); scene.add(key);
  const rim = new THREE.DirectionalLight('#9fc2ff', 0.9); rim.position.set(-3, 1, -3); scene.add(rim);
  scene.add(new THREE.AmbientLight('#ffffff', 0.25));

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  const HOME = new THREE.Vector3(0.2, 0.15, 4.7);
  camera.position.copy(HOME);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
  controls.minDistance = 3; controls.maxDistance = 9;
  controls.autoRotate = !calm(); controls.autoRotateSpeed = 0.6;
  renderer.domElement.addEventListener('pointerdown', () => { controls.autoRotate = false; });

  const root = new THREE.Group(); scene.add(root);
  const mats = [];
  let ready = false, t = 0, xray = false, labels = true, condMat = null;
  const anchor = {};

  // conduction : tubes lumineux, allumés selon l'instant
  const cond = new THREE.Group(); root.add(cond);
  function tube(points, radius) {
    const c = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    return new THREE.Mesh(new THREE.TubeGeometry(c, 40, radius, 8, false), condMat);
  }
  function buildConduction() {
    condMat = new THREE.MeshBasicMaterial({ color: '#ffb547', transparent: true, opacity: 0.55, depthTest: false });
    const node = (p, r) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), condMat.clone()); m.position.set(...p); m.renderOrder = 3; cond.add(m); return m; };
    anchor.saNode = node(ANAT.sa, 0.06); anchor.avNode = node(ANAT.av, 0.055);
    [ANAT.internodal, ANAT.bach, ANAT.rbb, ANAT.lbb].forEach(pts => { const m = tube(pts, 0.018); m.renderOrder = 3; cond.add(m); });
    cond.visible = false;
  }

  // temps d'activation par sommet, selon la structure : oreillettes depuis le nœud sinusal, ventricules de la pointe vers la base
  const zoneOf = name => /atrium/.test(name) ? 1 : /ventricle/.test(name) ? 0 : /coronary|cardiac_vein|papillary|valve/.test(name) ? 3 : 2;
  function activation(geo, toNorm, zoneId) {
    const pos = geo.attributes.position, n = pos.count, act = new Float32Array(n), actR = new Float32Array(n), actK = new Float32Array(n), zone = new Float32Array(n).fill(zoneId);
    const v = new THREE.Vector3(), sa = new THREE.Vector3(...ANAT.sa), apex = new THREE.Vector3(...ANAT.apex);
    const av = new THREE.Vector3(...ANAT.av), kent = new THREE.Vector3(...ANAT.kent);
    const axis = new THREE.Vector3(...ANAT.base).sub(apex), L2 = axis.lengthSq();
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(toNorm);
      if (zoneId === 1) {
        act[i] = TIMES.aStart + clamp(v.distanceTo(sa) / 1.45, 0, 1) * (TIMES.aEnd - TIMES.aStart);
        actR[i] = TIMES.aStart + clamp(v.distanceTo(av) / 1.2, 0, 1) * (TIMES.aEnd - TIMES.aStart);   // P rétrograde : depuis le nœud AV
      } else if (zoneId === 0) {
        const h = clamp(v.clone().sub(apex).dot(axis) / L2, 0, 1);
        act[i] = TIMES.vStart + 0.014 + h * (TIMES.vEnd - TIMES.vStart - 0.024);
        actK[i] = TIMES.vStart + clamp(v.distanceTo(kent) / 1.6, 0, 1) * 0.12;                           // pré-excitation : depuis la voie accessoire
      } else { act[i] = 9; actR[i] = 9; actK[i] = 9; }
    }
    geo.setAttribute('aAct', new THREE.BufferAttribute(act, 1));
    geo.setAttribute('aActR', new THREE.BufferAttribute(actR, 1));
    geo.setAttribute('aActK', new THREE.BufferAttribute(actK, 1));
    geo.setAttribute('aZone', new THREE.BufferAttribute(zone, 1));
  }
  const COLORS = {
    left_ventricle: '#7a1f22', right_ventricle: '#842528', left_atrium: '#8a2c2d', right_atrium: '#913130',
    aorta: '#b5463e', descending_aorta: '#b5463e', pulmonary_trunk: '#4a5a98', superior_vena_cava: '#3d4b8a', inferior_vena_cava: '#3d4b8a',
    pulmonary_veins: '#b65a55', coronary_artery_right: '#d6463c', coronary_artery_left_main_lad: '#d6463c', coronary_artery_left_circumflex: '#d6463c',
    cardiac_veins: '#4f5fa3', aortic_valve: '#e9d6c4', pulmonary_valve: '#e9d6c4', mitral_valve: '#e9d6c4', tricuspid_valve: '#e9d6c4',
    papillary_muscles_left: '#7d2626', papillary_muscles_right: '#7d2626'
  };

  new GLTFLoader().load(MODEL, gltf => {
    const model = gltf.scene;
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
    const s = 2 / Math.max(size.x, size.y, size.z);
    model.position.sub(ctr); model.scale.setScalar(1);
    const holder = new THREE.Group(); holder.scale.setScalar(s); holder.add(model);
    if (opts.orient) holder.rotation.set(...opts.orient);
    root.add(holder); holder.updateMatrixWorld(true);
    // repère normalisé : coordonnées monde après mise à l'échelle (cœur dans [-1, 1])
    model.traverse(o => {
      if (!o.isMesh) return;
      o.geometry = o.geometry.clone();
      if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
      const name = (o.name || (o.parent && o.parent.name) || '').toLowerCase();
      activation(o.geometry, o.matrixWorld, zoneOf(name));
      const m = makeMaterial(COLORS[name] || '#8f2a2c');
      if (/vena_cava|aorta|pulmonary|atrium|valve/.test(name)) m.side = THREE.DoubleSide;
      if (/coronary|cardiac_vein/.test(name)) { m.clearcoat = 0.8; m.roughness = 0.35; }
      mats.push(m); o.material = m;
    });
    buildConduction();
    ready = true; msg.remove();
    resize(); render();
    if (opts.onReady) opts.onReady();
  }, undefined, () => { msg.textContent = 'Le modèle 3D n’a pas pu être chargé. La coupe reste disponible.'; });

  // plaques jaunes : celle de la phase en cours, reliée à son point par un filet
  const plateEls = PLATES.map(p => {
    const el = document.createElement('span'); el.className = 'h3d-plate off'; el.textContent = p.label; platesBox.append(el);
    return { ...p, el, v: new THREE.Vector3(...p.at) };
  });
  function placePlates() {
    const W = wrap.clientWidth, H = wrap.clientHeight;
    let svg = '';
    plateEls.forEach(p => {
      const on = labels && t >= p.a && t < p.b;
      p.el.classList.toggle('off', !on);
      if (!on) return;
      const pr = p.v.clone().applyMatrix4(root.matrixWorld).project(camera);
      const x = (pr.x + 1) / 2 * W, y = (1 - pr.y) / 2 * H;
      const w = p.el.offsetWidth, h = p.el.offsetHeight, side = x > W / 2 ? 1 : -1;
      const px = side > 0 ? clamp(x + 36, 8, W - w - 8) : clamp(x - 36 - w, 8, W - w - 8), py = clamp(y - 64, 52, H - h - 8);
      p.el.style.transform = `translate(${px}px, ${py}px)`;
      const lx = side > 0 ? px + 12 : px + w - 12, ly = py + h;
      svg += `<line x1="${lx}" y1="${ly}" x2="${x}" y2="${y}"/><circle cx="${x}" cy="${y}" r="5"/>`;
    });
    linesSvg.innerHTML = svg;
  }

  // rythme sinusal de l'atelier 2 : une seule horloge ; atelier 6 : état complet calculé depuis le tracé
  const st = { tA: 0, tV: 0, retro: 0, pre: 0, vk: 1, af: 0, flut: 0, flutPh: 0, clock: 0 };
  function setTime(tt) { t = tt; Object.assign(st, { tA: tt, tV: tt, retro: 0, pre: 0, vk: 1, af: 0, flut: 0 }); }
  function setState(o) { Object.assign(st, o); t = -1; }
  function updateConduction() {
    if (!condMat) return;
    cond.visible = xray || labels;
    const glow = Math.max(smooth(0, 0.03, t) * (1 - smooth(0.05, 0.09, t)), smooth(0.11, 0.15, t) * (1 - smooth(0.2, 0.24, t)));
    condMat.opacity = 0.35 + 0.6 * glow;
    anchor.saNode.material.opacity = 0.4 + 0.6 * (1 - smooth(0.03, 0.08, t));
    anchor.avNode.material.opacity = 0.4 + 0.6 * smooth(0.1, 0.14, t) * (1 - smooth(0.19, 0.23, t));
    const k = t < 0 ? 1 : 1 + 0.6 * (1 - smooth(0.02, 0.07, t)); anchor.saNode.scale.setScalar(k);
  }

  function resize() {
    const W = wrap.clientWidth, H = wrap.clientHeight; if (!W || !H) return;
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(wrap);

  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(wrap);
  function render() {
    if (ready && visible && wrap.offsetParent) {
      mats.forEach(m => {
        const u = m.userData.uniforms;
        u.uTA.value = st.tA; u.uTV.value = st.tV; u.uRetro.value = st.retro; u.uPre.value = st.pre; u.uVK.value = st.vk;
        u.uAF.value = st.af; u.uFlut.value = st.flut; u.uFlutPh.value = st.flutPh; u.uClock.value = st.clock;
        m.transparent = xray; m.opacity = xray ? 0.35 : 1; m.depthWrite = !xray; });
      updateConduction();
      controls.update();
      renderer.render(scene, camera);
      placePlates();
    }
    requestAnimationFrame(render);
  }

  wrap.querySelector('.h3d-tools').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k === 'labels') { labels = !labels; b.setAttribute('aria-pressed', labels); }
    if (b.dataset.k === 'xray') { xray = !xray; b.setAttribute('aria-pressed', xray); }
    if (b.dataset.k === 'reset') {
      controls.autoRotate = false;
      const from = camera.position.clone();
      if (window.gsap && !calm()) window.gsap.to(from, { x: HOME.x, y: HOME.y, z: HOME.z, duration: 0.9, ease: 'expo.inOut', onUpdate: () => camera.position.copy(from) });
      else camera.position.copy(HOME);
    }
  });

  return { setTime, setState, el: wrap, dispose() { renderer.dispose(); } };
}

window.Heart3D = { create, ANAT };
window.dispatchEvent(new Event('heart3d:ready'));
