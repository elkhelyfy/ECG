/* Atelier 1 : le patient en 3D et ses 10 électrodes (three.js).
   Corps (peau translucide), cage thoracique et cœur viennent de BodyParts3D (CC BY 4.0), dans un même repère :
   x = gauche du patient, y = haut, z = avant (voir assets/patient/LICENSE.md). Les sites des électrodes sont calculés
   sur l'anatomie (espaces intercostaux, lignes médio-claviculaire et axillaires) : assets/patient/electrodes.json.
   Le module suit l'état de l'appareil (js/machine.js) : électrode choisie, électrodes de la dérivation affichée,
   inversion des bras ; il dessine l'axe de la dérivation (− vers +) à travers le cœur, et le cœur bat avec le moniteur. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const BASE = 'assets/patient/';
const MM = 0.01315;                                   // unités de scène par millimètre (même échelle que le cœur)
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const LEAD_AXIS = {                                   // [pôle −, pôle +] ; 'W' = borne centrale de Wilson (centre du cœur)
  I: ['R', 'L'], II: ['R', 'F'], III: ['L', 'F'], aVR: ['W', 'R'], aVL: ['W', 'L'], aVF: ['W', 'F'],
  V1: ['W', 'V1'], V2: ['W', 'V2'], V3: ['W', 'V3'], V4: ['W', 'V4'], V5: ['W', 'V5'], V6: ['W', 'V6']
};
const LEAD_TXT = {
  I: 'DI : − bras droit → + bras gauche', II: 'DII : − bras droit → + jambe gauche', III: 'DIII : − bras gauche → + jambe gauche',
  aVR: 'aVR : + bras droit (contre la moyenne des 2 autres)', aVL: 'aVL : + bras gauche', aVF: 'aVF : + jambe gauche'
};
const label = l => (l === 'I' || l === 'II' || l === 'III') ? 'D' + l : l;

function create(host, M) {
  const wrap = document.createElement('div');
  wrap.className = 'p3d';
  wrap.innerHTML = `<div class="p3d-tags" aria-hidden="true"></div>
    <div class="h3d-tools"><button type="button" data-k="body">Corps</button><button type="button" data-k="chest">Thorax</button><button type="button" data-k="side">Profil gauche</button><button type="button" data-k="ribs" aria-pressed="true">Côtes</button></div>
    <p class="p3d-axis" aria-live="polite"></p>
    <p class="h3d-msg">Chargement du patient 3D…</p>`;
  host.prepend(wrap);
  const msg = wrap.querySelector('.h3d-msg'), tagsBox = wrap.querySelector('.p3d-tags'), axisTxt = wrap.querySelector('.p3d-axis');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', 'Patient en 3D avec les 10 électrodes de l’ECG ; touchez une électrode pour la sélectionner');
  wrap.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  const key = new THREE.DirectionalLight('#fff6ee', 1.6); key.position.set(4, 8, 10); scene.add(key);
  scene.add(new THREE.AmbientLight('#ffffff', 0.3));
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;

  const world = new THREE.Group(); scene.add(world);
  const ribsGroup = new THREE.Group(), heartGroup = new THREE.Group(), elecGroup = new THREE.Group(), wireGroup = new THREE.Group(), axisGroup = new THREE.Group();
  world.add(ribsGroup, heartGroup, elecGroup, wireGroup, axisGroup);
  const sites = {}, elec = {}, tags = {};
  let views = null, state = null, ready = false, bbox = null;

  const loader = new GLTFLoader();
  const load = url => new Promise((res, rej) => loader.load(url, res, undefined, rej));
  Promise.all([load(BASE + 'patient.glb'), load('assets/heart/heart.glb'), fetch(BASE + 'electrodes.json').then(r => r.json())])
    .then(([body, heart, ej]) => {
      // on recense d'abord les maillages : les déplacer pendant le parcours de l'arbre en ferait sauter
      const meshes = []; body.scene.traverse(o => { if (o.isMesh) meshes.push(o); });
      meshes.forEach(o => {
        const n = (o.name || (o.parent && o.parent.name) || '').toLowerCase();
        if (/skin|body|peau/.test(n)) {
          // ligne médiane mesurée avant de bouger le bras (le bras écarté élargit la boîte englobante)
          o.geometry.computeBoundingBox(); bodyMid = (o.geometry.boundingBox.min.x + o.geometry.boundingBox.max.x) / 2;
          abductLeftArm(o);
          dress(o);
          o.material = new THREE.MeshPhysicalMaterial({ color: '#d8a48b', roughness: 0.55, sheen: 0.5, sheenColor: new THREE.Color('#ffd2bf'), transparent: true, opacity: 0.36, depthWrite: false });
          o.renderOrder = 2;
        } else {
          o.material = new THREE.MeshStandardMaterial({ color: /cartilage/.test(n) ? '#dfe7e6' : '#eee3d0', roughness: 0.7 });
          ribsGroup.attach(o);
        }
      });
      world.add(body.scene);
      heart.scene.traverse(o => { if (o.isMesh) o.material = new THREE.MeshStandardMaterial({ color: /vena_cava|pulmonary_trunk|cardiac_vein/.test(o.name) ? '#3d4b8a' : '#9a2a2c', roughness: 0.45 }); });
      heartGroup.add(heart.scene);
      bbox = new THREE.Box3().setFromObject(body.scene);
      Object.entries(ej.sites).forEach(([id, s]) => { sites[id] = { p: new THREE.Vector3(...s.pos), n: new THREE.Vector3(...(s.normal || [0, 0, 1])).normalize(), landmark: s.landmark }; });
      if (armXf && sites.L) { sites.L.p = armXf(sites.L.p, 1); sites.L.n = armXf(sites.L.n, 1, true).normalize(); }
      buildElectrodes();
      setupViews();
      ready = true; msg.remove();
      resize(); go('body', true);
      M.subscribe(st => { state = st; refresh(); });
      M.onBeat(() => beat());
    })
    .catch(() => { msg.textContent = 'Le patient 3D n’a pas pu être chargé : le schéma reste disponible.'; wrap.dispatchEvent(new Event('p3d:fail', { bubbles: true })); });

  /* bras gauche écarté (abduction de 30° autour de l'épaule), comme pour poser V6 : sur le modèle d'origine le bras
     repose contre le thorax et la peau du bras et du thorax ne fait qu'une surface jusqu'à mi-hauteur.
     Poids : 1 pour le bras libre, transition douce dans la zone fusionnée ; la paroi thoracique (V6) ne bouge pas. */
  let armXf = null, bodyMid = 0;
  function abductLeftArm(skin) {
    const g = skin.geometry, pos = g.attributes.position, n = pos.count, mid = bodyMid;
    const piv = new THREE.Vector2(mid + 2.3, 1.5), ang = 30 * Math.PI / 180;
    const sm = (a, b, v) => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
    // bord du thorax / de la hanche selon la hauteur (mesuré sur le modèle) : le bras commence juste au-delà
    // sous la hanche, la cuisse s'arrête à 2,2 et la main commence à 2,8 : seuil fixe entre les deux
    const torso = y => (y < -4.8 ? 2.4 : 2.0 + Math.max(0, -2.4 - y) * 0.06);
    const weight = (x, y) => {
      const dx = x - mid; if (dx <= 0 || y > 1.9 || y < -9.2) return 0;
      const t0 = torso(y) + 0.05, fused = sm(2.25, 2.6, dx), free = sm(t0, t0 + 0.12, dx), low = sm(-1.6, -2.4, y);
      return (fused * (1 - low) + free * low) * (1 - sm(1.3, 1.9, y));
    };
    const rot = (x, y, w) => { const a = ang * w, c = Math.cos(a), si = Math.sin(a), rx = x - piv.x, ry = y - piv.y; return [piv.x + rx * c - ry * si, piv.y + rx * si + ry * c]; };
    const before = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i), y = pos.getY(i); before[i * 3] = x; before[i * 3 + 1] = y; before[i * 3 + 2] = pos.getZ(i);
      const w = weight(x, y);
      if (w > 0) { const [nx, ny] = rot(x, y, w); pos.setXY(i, nx, ny); }
    }
    // triangles qui reliaient la main à la cuisse (contact dans le modèle) : étirés par l'abduction, on les retire
    if (g.index) {
      const idx = g.index.array, keep = [];
      const len = (A, a, b) => Math.hypot(A(a, 0) - A(b, 0), A(a, 1) - A(b, 1), A(a, 2) - A(b, 2));
      const pre = (i, k) => before[i * 3 + k], post = (i, k) => (k === 0 ? pos.getX(i) : k === 1 ? pos.getY(i) : pos.getZ(i));
      for (let t = 0; t < idx.length; t += 3) {
        const a = idx[t], b = idx[t + 1], c = idx[t + 2];
        const grow = Math.max(len(post, a, b) - len(pre, a, b), len(post, b, c) - len(pre, b, c), len(post, c, a) - len(pre, c, a));
        if (grow < 0.35) keep.push(a, b, c);
      }
      g.setIndex(keep);
    }
    pos.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
    armXf = (v, w, dir) => {
      if (dir) { const a = ang * w, c = Math.cos(a), si = Math.sin(a); return new THREE.Vector3(v.x * c - v.y * si, v.x * si + v.y * c, v.z); }
      const [nx, ny] = rot(v.x, v.y, w); return new THREE.Vector3(nx, ny, v.z);
    };
  }

  /* pudeur : un drap d'hôpital noué autour des hanches. Pour chaque tranche horizontale du bassin, le drap suit
     l'enveloppe convexe du corps (bras exclus) : il cache la région génitale sans rien retirer du modèle. */
  function dress(skin) {
    const pa = skin.geometry.attributes.position, n = pa.count, mid = bodyMid;
    const P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P[i * 3] = pa.getX(i); P[i * 3 + 1] = pa.getY(i); P[i * 3 + 2] = pa.getZ(i); }
    const Y0 = -8.15, Y1 = -4.95, STEP = 0.16, SEG = 56, PAD = 0.13, HALF = 2.35;
    const hull = pts => {                                         // enveloppe convexe 2D (chaîne monotone)
      pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
      const lo = [], up = [];
      pts.forEach(p => { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
      for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
      return lo.slice(0, -1).concat(up.slice(0, -1));
    };
    const rings = [];
    for (let y = Y0; y <= Y1 + 1e-6; y += STEP) {
      const pts = [];
      for (let i = 0; i < n; i++) { const py = P[i * 3 + 1]; if (Math.abs(py - y) < STEP * 0.75 && Math.abs(P[i * 3] - mid) < HALF) pts.push([P[i * 3], P[i * 3 + 2]]); }
      if (pts.length < 8) continue;
      const h = hull(pts), cx = h.reduce((a, p) => a + p[0], 0) / h.length, cz = h.reduce((a, p) => a + p[1], 0) / h.length;
      // rayon du contour à chaque angle (intersection rayon / polygone), puis épaisseur du drap
      const ring = [];
      for (let k = 0; k < SEG; k++) {
        const a = k / SEG * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
        let best = 0;
        for (let e = 0; e < h.length; e++) {
          const [x1, z1] = h[e], [x2, z2] = h[(e + 1) % h.length];
          const ex = x2 - x1, ez = z2 - z1, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue;
          const t = ((x1 - cx) * ez - (z1 - cz) * ex) / den, u = ((x1 - cx) * dz - (z1 - cz) * dx) / den;
          if (t > 0 && u >= 0 && u <= 1) best = Math.max(best, t);
        }
        ring.push([cx + dx * (best + PAD), y, cz + dz * (best + PAD)]);
      }
      rings.push(ring);
    }
    if (rings.length < 2) return;
    const pos = [], ind = [];
    rings.forEach(r => r.forEach(p => pos.push(...p)));
    for (let r = 0; r < rings.length - 1; r++) for (let k = 0; k < SEG; k++) {
      const a = r * SEG + k, b = r * SEG + (k + 1) % SEG, c = a + SEG, d = b + SEG;
      ind.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals();
    const drape = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#b9ccd8', roughness: 0.95, side: THREE.DoubleSide }));
    drape.name = 'drap'; drape.renderOrder = 1;
    skin.parent.add(drape); drape.position.copy(skin.position); drape.quaternion.copy(skin.quaternion); drape.scale.copy(skin.scale);
  }

  /* électrodes : pastille de mousse + bouton-pression coloré, posées sur la peau selon la normale */
  function buildElectrodes() {
    const foam = new THREE.CylinderGeometry(20 * MM, 20 * MM, 2 * MM, 32), snap = new THREE.SphereGeometry(5 * MM, 16, 12);
    const ring = new THREE.TorusGeometry(25 * MM, 2.2 * MM, 10, 40);
    M.ELEC.forEach(e => {
      if (!sites[e.id]) return;
      const g = new THREE.Group();
      // électrodes dessinées par-dessus la peau translucide et le bras : V6, sous le bras sur ce modèle, reste visible
      const top = o => Object.assign(o, { transparent: true, depthTest: false });
      const f = new THREE.Mesh(foam, top(new THREE.MeshStandardMaterial({ color: '#f4f2ee', roughness: 0.9 })));
      const s = new THREE.Mesh(snap, top(new THREE.MeshStandardMaterial({ color: e.color, roughness: 0.35, metalness: 0.2 })));
      s.position.y = 3 * MM;
      const lit = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: '#ffc72c' })); lit.rotation.x = Math.PI / 2; lit.visible = false;
      const sel = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: '#0e2a47' })); sel.rotation.x = Math.PI / 2; sel.scale.setScalar(1.18); sel.visible = false;
      g.add(f, s, lit, sel);
      g.userData = { id: e.id, lit, sel };
      [f, s].forEach(m => { m.userData.id = e.id; m.renderOrder = 10; });
      [lit, sel].forEach(m => { m.material.depthTest = false; m.material.transparent = true; m.renderOrder = 11; });
      elecGroup.add(g); elec[e.id] = g;
      const t = document.createElement('span'); t.className = 'p3d-tag'; t.textContent = e.tag;
      t.style.setProperty('--ec', e.color); tagsBox.append(t); tags[e.id] = t;
    });
    placeElectrodes(false);
  }
  // inversion des bras : l'électrode rouge part au poignet gauche, la jaune au poignet droit
  function siteOf(id, swap) { return swap && id === 'R' ? sites.L : swap && id === 'L' ? sites.R : sites[id]; }
  function placeElectrodes(swap) {
    Object.entries(elec).forEach(([id, g]) => {
      const s = siteOf(id, swap);
      g.position.copy(s.p).addScaledVector(s.n, 1.5 * MM);
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), s.n);
    });
    buildWires();
  }
  /* câbles : du boîtier (à droite du patient, à hauteur de la taille) à chaque électrode, avec une légère chute */
  function buildWires() {
    wireGroup.clear();
    if (!bbox) return;
    const boxP = new THREE.Vector3(bbox.min.x - 140 * MM, (sites.V4.p.y + sites.F.p.y) / 2, sites.V1.p.z + 60 * MM);
    const jb = new THREE.Mesh(new THREE.BoxGeometry(60 * MM, 90 * MM, 30 * MM), new THREE.MeshStandardMaterial({ color: '#1b2a38', roughness: 0.5 }));
    jb.position.copy(boxP); wireGroup.add(jb);
    M.ELEC.forEach((e, i) => {
      const g = elec[e.id]; if (!g) return;
      const a = boxP.clone().add(new THREE.Vector3(30 * MM, 40 * MM - i * 9 * MM, 0)), b = g.position.clone();
      const mid = a.clone().lerp(b, 0.5); mid.y -= 0.12 * a.distanceTo(b); mid.z += 40 * MM;
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, a.clone().lerp(mid, 0.5), mid, b]), 48, 2.2 * MM, 6, false),
        new THREE.MeshStandardMaterial({ color: e.color, roughness: 0.6 }));
      tube.userData.id = e.id; wireGroup.add(tube);
    });
  }

  /* axe de la dérivation affichée : flèche jaune du pôle − au pôle + */
  function drawAxis() {
    axisGroup.clear();
    if (!state) return;
    const ax = LEAD_AXIS[state.lead]; if (!ax) return;
    const center = new THREE.Vector3(0.05, -0.2, 0.15);
    const P = id => id === 'W' ? center.clone() : (elec[id] ? elec[id].position.clone() : center.clone());
    const a = P(ax[0]), b = P(ax[1]), dir = b.clone().sub(a), len = dir.length(); dir.normalize();
    const mat = new THREE.MeshBasicMaterial({ color: '#ffc72c', depthTest: false, transparent: true, opacity: 0.95 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(6 * MM, 6 * MM, Math.max(0.01, len - 60 * MM), 12), mat);
    shaft.position.copy(a).addScaledVector(dir, (len - 60 * MM) / 2);
    shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const head = new THREE.Mesh(new THREE.ConeGeometry(13 * MM, 48 * MM, 16), mat);
    head.position.copy(b).addScaledVector(dir, -24 * MM);
    head.quaternion.copy(shaft.quaternion);
    shaft.renderOrder = head.renderOrder = 5;
    axisGroup.add(shaft, head);
    axisTxt.textContent = LEAD_TXT[state.lead] || `${label(state.lead)} : + électrode ${state.lead}, − borne centrale (moyenne des 3 membres)`;
  }

  function refresh() {
    if (!ready || !state) return;
    placeElectrodes(state.swap);
    Object.values(elec).forEach(g => {
      g.userData.lit.visible = state.lit.includes(g.userData.id);
      g.userData.sel.visible = state.sel === g.userData.id;
      tags[g.userData.id].classList.toggle('lit', g.userData.lit.visible);
      tags[g.userData.id].classList.toggle('sel', g.userData.sel.visible);
    });
    drawAxis();
  }

  function beat() {
    if (!window.gsap || calm()) return;
    window.gsap.fromTo(heartGroup.scale, { x: 1, y: 1, z: 1 }, { x: 0.93, y: 0.95, z: 0.93, duration: 0.12, ease: 'power2.out', yoyo: true, repeat: 1 });
  }

  /* vues : corps entier, thorax (V1 à V6 et côtes), profil gauche (lignes axillaires) */
  function setupViews() {
    const c = bbox.getCenter(new THREE.Vector3()), h = bbox.max.y - bbox.min.y;
    // thorax : centré sur V1 à V5, à hauteur du 4e-5e espace intercostal
    const chest = ['V1', 'V2', 'V3', 'V4', 'V5'].reduce((a, k) => a.add(sites[k].p), new THREE.Vector3()).multiplyScalar(1 / 5);
    chest.z = 0.2;
    views = {
      body: { pos: new THREE.Vector3(c.x + h * 0.12, c.y + h * 0.04, h * 2.15), target: c.clone() },
      chest: { pos: new THREE.Vector3(chest.x + 0.3, chest.y + 0.9, chest.z + h * 0.52), target: chest.clone() },
      side: { pos: new THREE.Vector3(chest.x + h * 0.4, chest.y + 1, chest.z + h * 0.18), target: chest.clone() }
    };
    controls.minDistance = h * 0.12; controls.maxDistance = h * 2.2;
  }
  function go(k, now) {
    const v = views[k]; if (!v) return;
    if (now || !window.gsap || calm()) { camera.position.copy(v.pos); controls.target.copy(v.target); controls.update(); return; }
    window.gsap.to(camera.position, { x: v.pos.x, y: v.pos.y, z: v.pos.z, duration: 1, ease: 'expo.inOut' });
    window.gsap.to(controls.target, { x: v.target.x, y: v.target.y, z: v.target.z, duration: 1, ease: 'expo.inOut' });
  }
  wrap.querySelector('.h3d-tools').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k === 'ribs') { ribsGroup.visible = !ribsGroup.visible; b.setAttribute('aria-pressed', ribsGroup.visible); return; }
    go(b.dataset.k);
  });

  /* toucher une électrode (ou son câble) la sélectionne dans l'appareil */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || !ready) return;
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects([elecGroup, wireGroup], true).find(h => h.object.userData.id);
    if (hit) M.select(hit.object.userData.id);
  });

  // étiquettes : posées un peu en dehors de la peau ; si deux se chevauchent, la suivante glisse vers le bas
  function placeTags() {
    const W = wrap.clientWidth, H = wrap.clientHeight, v = new THREE.Vector3(), placed = [];
    const order = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'R', 'L', 'F', 'N'].filter(id => elec[id]);
    order.forEach(id => {
      const g = elec[id], t = tags[id];
      v.copy(g.position).applyMatrix4(world.matrixWorld);
      const out = v.clone().add(siteOf(id, state && state.swap).n.clone().multiplyScalar(60 * MM)).project(camera);
      v.project(camera);
      const w = t.offsetWidth, h = t.offsetHeight;
      let x = (out.x + 1) / 2 * W - w / 2, y = (1 - out.y) / 2 * H - h / 2;
      for (let k = 0; k < 8; k++) {
        const hit = placed.find(p => x < p.x + p.w + 2 && x + w + 2 > p.x && y < p.y + p.h + 2 && y + h + 2 > p.y);
        if (!hit) break;
        y = hit.y + hit.h + 3;
      }
      placed.push({ x, y, w, h });
      t.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      t.style.opacity = v.z < 1 ? 1 : 0;
    });
  }

  function resize() {
    const W = wrap.clientWidth, H = wrap.clientHeight; if (!W || !H) return;
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(wrap);
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(wrap);
  (function render() {
    if (ready && visible && wrap.offsetParent) { controls.update(); renderer.render(scene, camera); placeTags(); }
    requestAnimationFrame(render);
  })();
  return { el: wrap, go };
}

window.Patient3D = { create };
window.dispatchEvent(new Event('patient3d:ready'));
