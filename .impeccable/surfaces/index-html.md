---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Surface brief: Onde par onde (whole app, index.html)

Scope: full redesign of the 7 workshops (machine, du cœur au tracé, méthode, atlas, entraînement, supraventriculaire, cas cliniques), plus a rotatable 3D heart and real PTB-XL recordings beside the simulations.
Mode: operate. Audience: externes en stage, internes (see PRODUCT.md). Phone first.
Job: read a tracing systematically, link each wave to the heart, decide the conduite à tenir.
Constraints: static HTML/CSS/vanilla JS, CDN libraries allowed (GSAP, three.js); every existing function, case, annotation, caliper and assistant must keep working; French copy preserved.
Open decisions: 3D model source and licence (pending); real recordings available per case (pending).

## Direction contract

THESIS: The app is the hospital the student already walks: each workshop is a colour-coded wing with its own sign plate, and yellow annotation plates point from a wave on the tracing to the structure on the heart that makes it. It refuses the white-card medical app with a blue primary button and a cartoon heart icon.

OWN-WORLD: Corridor-grey ground #E9EEEC, signage navy #0E2A47 as ink and shell, seven wing colours (machine #3C5A99, cœur #C8102E, méthode #00857C, atlas #1F4E9C, entraînement #C26A00, supra #6A3D9A, cas #A23B63) used only on the wing plate, route strip and wing-owned controls; annotation yellow #FFC72C reserved for pointers, cursor and annotations, never in chrome or tracing; ECG paper stays real pink millimetre with black ink. Type: Signika (signage face) for everything, Overpass Mono only for measured values. Enamel plates: 6px radius, flat, no shadows, no card chrome; hierarchy by plate colour and type scale.

STORY: The student sees where they are (wing plate, route strip), reads the trace on real paper, scrubs one cursor that drives the 3D heart and the phase readout together, follows yellow plates to the cause, then takes the arrow plate to the next wing.

FIRST VIEWPORT: Phone 390 wide: navy route strip with 7 numbered wing tabs (current one outlined in yellow) above a full-width wing plate in the wing colour (pictogram tile + "Atelier n · vous êtes ici" + title); the workshop's main object directly below (3D heart, machine, trace) at full width; the tracing on pink paper with the yellow cursor; measured values in Overpass Mono; the next wing as a full-width arrow plate in that wing's colour at the end of the page. Desktop keeps the same shell with the route strip as a top bar and two-column work areas.

FORM: Hospital wayfinding signage, position 4 of the grounded list, seed:a73f0d3588df76aa. Raises: yellow reserved for overlays (orienteering); one-device-pixel calipers and leader lines (ruling engine); atlas index as a packed grid of mini-tracings with seen/mastered marks (catalog); one scrubber drives heart, cursor and readout (specimen); a changed measurement stays lit until moved on (gate board); no card chrome, type scale carries hierarchy (metro). Signature move: the wing-colour flood when entering a workshop, and yellow plates with leader lines linking trace and heart.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
