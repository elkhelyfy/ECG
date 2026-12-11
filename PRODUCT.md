# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Externes en stage**: French-speaking medical students on hospital rotations who must read ECGs at the bedside, on call and in the emergency room, not only for exams. Often on a phone, between patients or on the commute.
- **Internes / jeunes médecins**: residents in cardiology, emergency medicine or ICU who want a deeper reference and a place to check a pattern quickly.
- Job: recognise a rhythm or pattern on a 12-lead tracing, understand the mechanism behind it, and know what to do next for the patient.

## Product Purpose
« Onde par onde » teaches the electrocardiogram from the mechanism up: from the machine and electrodes, through the heart's electrical activity, to a systematic reading method, an atlas of annotated tracings, drills and clinical cases. Success: a student facing an unknown ECG on a ward reads it systematically, names the diagnosis, explains why, and knows the conduite à tenir.

## Positioning
- Every simulated tracing comes from an explicit electrophysiological model (dipole projected on each lead), so each wave, interval and annotation is exact and explainable, and the heart view can show what happens at the exact instant under the cursor.
- Real patient recordings (open databases) sit alongside the simulations so students see what the pattern looks like in a real patient.
- An assistant under every tracing answers « pourquoi ce diagnostic ? / pourquoi pas celui-là ? » using measurements taken from the tracing on screen.

## Operating Context
- Used on the phone first (wards, on call, commute), also on a laptop for longer study sessions.
- Students compare with real ECGs they meet in the ward; the vocabulary is French medical vocabulary (DI, DII, aVR, V1–V6, BAV, ESV, TRIN, STEMI…).

## Capabilities and Constraints
- Static site (HTML/CSS/vanilla JS, no build step) served by a Cloudflare Worker that also proxies the assistant (OpenRouter, password protected). Third-party libraries may be loaded from a CDN (user-approved: GSAP and other animation/CSS libraries).
- Workshops: 1 machine, 2 heart-to-tracing, 3 reading method, 4 atlas (66 cases), 5 drills (quiz), 6 supraventricular arrhythmias, 7 clinical cases.
- Requested: a realistic, human, rotatable 3D heart (needs a model whose licence allows reuse, with attribution); real ECG recordings from open databases (e.g. PhysioNet PTB-XL, CC BY 4.0) in addition to the simulations.
- Annotations, caliper measurements and assistant measurements are exact on simulated tracings; on real recordings they are limited to what the source data provides.

## Brand Commitments
- Name: « Onde par onde ». All interface text in French.
- Voice: clear, precise, clinically correct; teaches the « pourquoi ».

## Evidence on Hand
- 66 atlas cases with fiches (`js/cases.js`), 18 clinical vignettes (`js/clinic.js`), supraventricular workshop content and ESC 2019 / ESC 2024 references (`index.html`).
- No testimonials, usage numbers or endorsements exist: do not invent any.
- Medical content was written without external review: keep doses and recommendations conservative and cite sources.

## Product Principles
1. Mechanism first: every pattern is explained by what the heart is doing.
2. Clinically honest: synthetic tracings are labelled as such; real recordings are credited to their source.
3. Ward-ready: a student must be able to use it one-handed on a phone, fast.
4. Systematic reading over pattern guessing.

## Accessibility & Inclusion
- Respect reduced motion; colour is never the only carrier of meaning on tracings and annotations; text must stay legible on small screens.
