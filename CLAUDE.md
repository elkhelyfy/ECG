# CLAUDE.md — « Onde par onde » (ECG learning platform)

Interactive ECG course for French medical students. **All UI text, comments and commit content are in French**; keep that (code identifiers are English/French mix). Synthetic ECGs are generated in the browser from a dipole model; real 12-lead recordings (PTB-XL) sit beside them in the atlas and clinical cases. Product truth: `PRODUCT.md`. Visual direction ("Hospital signs" wayfinding world): `.impeccable/surfaces/index-html.md` (direction contract) and `DESIGN.md` once written.

## Stack (no build step)
- Plain HTML/CSS/vanilla JS, each `js/*.js` is an IIFE that hangs one global on `window` (except `heart3d.js`, an ES module). No bundler, no `package.json`, no tests, no linter.
- CDN libs (index.html bottom): **GSAP 3.13** (+Flip) as `window.gsap`; **three.js 0.170** via an `importmap` (`three`, `three/addons/`). Fonts: Google Fonts **Signika** (all text) + **Overpass Mono** (measured values only).
- Cloudflare Worker (`worker/index.js`) serves the repo root as static assets (`ASSETS` binding) + `/api/auth` and `/api/chat` (OpenRouter proxy, SSE streamed). Config in `wrangler.jsonc` → use **wrangler**, not `cf`.
- Run locally: `npx wrangler dev` (needs `.env`, see `.env.example`: `OPEN_ROUTER_API`, `CHAT_PASSWORD`, optional `OPENROUTER_MODEL`). A plain static server also works but the assistant is then offline.
- **Never read or print `.env`** (real secrets). `.assetsignore` keeps worker/config/secrets out of the published assets — update it if adding tooling files at root.

## Cache busting — remember on every change
`index.html` loads `css/app.css?v=N` (line ~9) and each script with `?v=N` (lines ~485-501). Bump the version of whatever you changed.

## Script load order & globals (index.html bottom)
| File | Global | Role |
|---|---|---|
| `engine.js` | `ECG` | Synthesis engine. `render(spec)` → `{fs, duration, N, leads{I..V6}, events, bg}`. Holds `MORPHS` (beat shapes as 3D vector components `C(t,w,[x,y,z],w2)`), `RHYTHMS`, `BG` (background activity: AF, flutter…), `beat()`, `rng`. FS = 500 Hz. |
| `cases.js` (largest, ~95 KB) | `ECGCASES` | `{CATS, CASES, byId, GEN}`. 66 cases. Rhythm generators at top (incl. `ectopy()` pattern generator, `PVC2` morph), then the `CASES` array; last two blocks = `atyp` and `es` categories. |
| `sound.js` | `HeartSound` | Heart sounds (Web Audio synthesis): `beatsOf(data)` (B1 at QRS+35 ms, B2 at end of T; PR/RR/PVC-dependent loudness), `button(paper)` loops the visible span with a yellow playhead (`paper.timeToPx`), `crossing(beats,a,b,span)` for cursor-driven views (workshops 2 and 6), `toggle(cb)`, `beatNow(qt)` (machine). |
| `paper.js` | `Paper` (class), `cssVar` | Renders 12-lead or strip on canvas, annotations (`marks`), caliper. Sets `host.__paper` (read by chat). 12-lead papers print an `.ecg-meas` header above the paper (`ECG.metrics`) with the heart-sound button; strips get a floating sound button unless `{sound:false}`. |
| `chat.js` | `Chat` | `{attach(host, ctxFn), forCase, plain, measure}` — assistant box under a trace; sends trace description + extracted measurements to `/api/chat`. Password stored in localStorage `ecg.chatpass`. |
| `machine.js` | `Machine` | Tab 1 « La machine »: CARDIO·12 cart, live 12-lead screen (3×4 `SCREEN` + rhythm lead from the dial), printer strip, membrane keys (incl. heart sounds), monitor measurements. Exposes `ELEC`, `subscribe(fn)` (sel/lit/lead/swap state), `select(id)`, `onBeat(fn)` for the 3D patient; SVG `#patientSvg` is the fallback. |
| `heart.js` | `Heart` | Tab 2 « Du cœur au tracé »: cycle timeline `PHASES` (0–0.82 s), DII trace, scrubber; `frame(t)` also drives the 3D heart (`els.h3d.setTime(t)`); 2D cross-section + vector lab behind the « Coupe et vecteur » toggle. |
| `method.js` | `Method` | Tab 3 « Méthode » (10-step reading `STEPS` + calculators). |
| `atlas.js` | `Atlas` | Tab 4 Atlas + Tab 5 Entraînement (quiz). `fiche(c)` builds the teaching sheet; `toolbar(prefix, paper)` is reused by clinic. |
| `heartsim.js` | `HeartSim` | `{create(svgHost, opts)}` SVG heart animated from trace events, synced with cursor on DII. Used by supra. |
| `supra.js` | `Supra` | Tab 6 Supraventriculaire: mechanism map (HeartSim), RP position, adenosine test, algorithm, summary table, CHA₂DS₂-VA, in-page fiche dialog. |
| `real.js` | `Real` | Real recordings: `data/ptbxl/manifest.json` + `<ecg_id>.i16` (Int16 LE, lead-major, µV, 500 Hz × 5000). `ready` promise, `forCase(caseId)`, `load(rec)` → Paper-compatible data (no `events`, so no marks / exact chat measures; simple R-peak detection in `peaks`), `describe(rec, d)` for the assistant, `who(rec)`. 29 records for 25 cases. |
| `heart3d.js` (module) | `Heart3D` | three.js heart: `create(host)` → `{setTime(t)}`. Model `assets/heart/heart.glb` (BodyParts3D, CC BY 4.0, 20 named meshes, frame x = patient left, y = up, z = anterior; credit in footer `#heartCredit` and `assets/heart/LICENSE.md`). Per-vertex activation time by mesh name (atria from SA node, ventricles apex→base) + shader glow/contraction; conduction tubes; yellow HTML plates per phase (`PLATES`). Anchors in `ANAT`. Fires `heart3d:ready`. `setTime(t)` = sinus cycle (workshop 2); `setState({tA,tV,retro,pre,vk,af,flut,flutPh,clock})` = arrhythmia state computed by `supra.js drive3D` from heartsim's `onFrame(t,S)`. |
| `patient3d.js` (module) | `Patient3D` | `create(host, Machine)`: BodyParts3D body (`assets/patient/patient.glb`: translucent skin, ribs/sternum/clavicles) + `assets/heart/heart.glb` in the same frame; electrodes placed from `assets/patient/electrodes.json`, coloured wires to a cable box, yellow ring on electrodes of the displayed lead, yellow lead-axis arrow (− → +, Wilson terminal = heart centre), raycast click → `Machine.select`, views Corps / Thorax / Profil gauche. Modesty: `dress()` wraps a hospital sheet (per-slice convex hull of the pelvis, arms excluded) around the hips; the skin mesh is never edited for this (mesh smoothing failed: the genitals connect through long patch triangles). `abductLeftArm()` raises the left arm 30 degrees about the shoulder so V6 (mid-axillary line) is exposed; the midline `bodyMid` is measured before it. The GLB stores positions interleaved with normals (24-byte stride): always read them through `attribute.getX/Y/Z`, never `.array`. Fires `patient3d:ready`; dispatches `p3d:fail` → machine shows the SVG. |
| `clinic.js` | `Clinic` | Tab 7 « Cas cliniques »: `CC` array of vignettes `{id, group, caseId, autres[3], titre (must not reveal diagnosis), patient, terrain, histoire, constantes[[k,v]], examen, lecture[], diagnostic, conduite[], retenir}`; ECG = atlas case `caseId` (seed 17). Progress in localStorage `ecg.cc`. After answering, offers the same diagnosis in a real patient. |
| `app.js` | — | Hash router: views `machine, modele, methode, atlas, quiz, supra, cas` → `#view-<id>`; lazy `init()` per view; `redraw()` on theme change; global click handler for `a[data-case]` links → opens atlas case. Appends a `.next-plate` (arrow to next wing) to each view; GSAP wing-plate clip-path reveal on view change (skipped under reduced motion). |

Module contract: each view module exposes `init()` + `redraw()`/`refresh()`; `app.js` calls them. New view = add section `#view-x` in HTML, tab link `data-view="x"`, entry in `VIEWS` and init/redraw in `app.js`.

## Case object shape (`js/cases.js`)
```js
{ id, cat /* base|supra|atyp|ventri|es|cond|isch|divers */, title, tags /* 'Urgence'|'Piège'|'Concours'… */,
  short, spec: sp(rhythmFn, { bg, morphs, armSwap, … }) /* seed => render spec */,
  marks: [{ lead, f /* 'p'|'qrs'|'beat'|'rr'|'cal'… */, label }],
  criteres: [], mecanisme, pieges: [], conduite, retenir, confond: [caseIds] }
```
Rhythm fn signature: `(r /*rng*/, D /*seconds*/) => events[]`, events like `{type:'P'|'QRS', t, m: morphName, qrsT, conducted, ectopic}`. Helpers: `S(opts)` = sinus, `sp()`, generators in `GEN` (`atrial, regularQRS, flutterVar, irregular, preexAF`). Extrasystoles: `ectopy({pattern, hr, lead, run, runRR, cpl})`, one char per beat — `N` sinus, `V` PVC, `W` PVC 2nd focus (needs `morphs:{pvc2: PVC2}`), `R` R-on-T, `I` interpolated, `2` couplet, `3` salvo, `A` PAC, `B` blocked PAC, `X` aberrant PAC (BBD), `J` junctional. `marks.which` string picks the first QRS with that morph name; number = QRS index (RR marks: index → next). New morph names should get a label in `chat.js` `Q_LABEL`. Quick headless check: load `engine.js` + `cases.js` in Node with `globalThis.window = globalThis` and `E.render(c.spec(17))`.

## Navigating big files (read by range, don't read whole)
- `index.html` (~30 KB): tabs 17-25, `#view-machine` 31, `#view-modele` 128, `#view-methode` 193, `#view-atlas` 240, `#view-quiz` 267, `#view-supra` 295, `#view-cas` 451, footer credits ~483, scripts 485+.
- `css/app.css` (~60 KB): tokens `:root` 4-70 (wing colours `--w-*`, per-view `--wing`), light theme only (`color-scheme: light` ~72, dark mode removed on request), sections `/* ---------- name ---------- */`: route strip 136, wing plate 161, controls 191, machine 228, cœur au tracé 318, méthode 395, atlas 421, entraînement 464, supra 484, assistant 731, cas cliniques 774, cœur 3D 797, responsive 822.
- Use `grep -n` on section comments to locate; line numbers drift.

## Conventions
- Colors via CSS custom properties; canvas code reads them with `cssVar('--name')` so theme switches need a `redraw()`.
- Design rules (Hospital signs): each workshop = a wing colour (`--w-machine` … `--w-cas`, exposed as `--wing` inside its view) used only on its plate, tab and wing-owned controls; **yellow `--mark` is reserved** for annotations, cursors, calipers, focus ring (never chrome or tracing); ECG paper stays pink with black ink; flat enamel plates (6px radius, no borders/shadows), no eyebrow labels above headings (category tags go below), no one-sided border bars, monospace only for measured values.
- Annotation plates and caliper are drawn in `paper.js` (`drawMarks`, `drawCaliper`) at device-pixel hairlines with `--mark`/`--on-mark`/`--caliper`.
- `ECG.metrics(data)` (engine.js): rate, PR, QRS, QT/QTc Bazett, P/QRS/T axes from net area in DI/aVF on the most frequent beat; real data → rate only.
- SVG elements have no `.hidden` property: use `el.toggleAttribute('hidden', bool)`.
- Engine realism: respiratory amplitude modulation (±4.5%) and baseline drift are on by default; `spec.lifelike = false` disables the modulation.
- Impeccable design skill is installed (`.agents/skills/impeccable`, run its CLI via `.agents\skills\impeccable\scripts\impeccable.cmd` in PowerShell — `sh` is missing on this machine).
- Respect `prefers-reduced-motion` in animations (see `supra.js` `reduceMotion`).
- localStorage access is always wrapped in try/catch (`store` helpers).
- Escape HTML with local `esc()` when injecting text.
- Worker system prompt (French, pedagogical, 100-220 words) lives in `worker/index.js` `SYSTEM`; limits `MAX_MESSAGES=12`, `MAX_CONTEXT_CHARS=16000`.
- Git: no remote; commits in English imperative ("Add …", "Redesign …").
