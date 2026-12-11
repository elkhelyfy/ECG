---
name: Onde par onde
description: Apprendre l'ECG du mécanisme au lit du patient — la signalétique de l'hôpital appliquée à l'électrocardiogramme.
colors:
  corridor: "#e9eeec"
  enamel-white: "#ffffff"
  corridor-shade: "#dde5e3"
  signage-navy: "#0e2a47"
  navy-soft: "#445e78"
  line-grey: "#c3cfd0"
  wing-machine: "#3c5a99"
  wing-coeur: "#c8102e"
  wing-methode: "#00796f"
  wing-atlas: "#1f4e9c"
  wing-entrainement: "#b35f00"
  wing-supra: "#6a3d9a"
  wing-cas: "#a23b63"
  annotation-yellow: "#ffc72c"
  ecg-paper: "#fff5f3"
  ecg-grid-minor: "#f6c9c3"
  ecg-grid-major: "#e58f88"
  ecg-ink: "#121417"
  ok-green: "#0f6e47"
  alert-red: "#b0132c"
typography:
  display:
    fontFamily: "Signika, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 4.2vw, 3.3rem)"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.012em"
  headline:
    fontFamily: "Signika, Segoe UI, system-ui, sans-serif"
    fontSize: "1.6rem"
    fontWeight: 700
    lineHeight: 1.08
  title:
    fontFamily: "Signika, Segoe UI, system-ui, sans-serif"
    fontSize: "1.28rem"
    fontWeight: 600
    lineHeight: 1.08
  body:
    fontFamily: "Signika, Segoe UI, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Signika, Segoe UI, system-ui, sans-serif"
    fontSize: "0.86rem"
    fontWeight: 600
    lineHeight: 1.3
  measure:
    fontFamily: "Overpass Mono, ui-monospace, Consolas, monospace"
    fontSize: "0.8rem"
    fontWeight: 500
    lineHeight: 1.4
    fontFeature: "tnum"
rounded:
  tag: "4px"
  plate: "6px"
  device: "12px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "16px"
  lg: "22px"
  xl: "44px"
components:
  wing-plate:
    backgroundColor: "{colors.wing-coeur}"
    textColor: "{colors.enamel-white}"
    rounded: "{rounded.plate}"
    padding: "20px 22px 22px"
  route-tab:
    backgroundColor: "{colors.signage-navy}"
    textColor: "{colors.enamel-white}"
    rounded: "{rounded.plate}"
    padding: "6px 12px 6px 6px"
  button-primary:
    backgroundColor: "{colors.signage-navy}"
    textColor: "{colors.corridor}"
    rounded: "{rounded.plate}"
    padding: "10px 18px"
    height: "44px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.signage-navy}"
    rounded: "{rounded.plate}"
    padding: "10px 18px"
  toggle-on:
    backgroundColor: "{colors.annotation-yellow}"
    textColor: "{colors.signage-navy}"
    rounded: "{rounded.plate}"
    padding: "6px 12px"
  annotation-plate:
    backgroundColor: "{colors.annotation-yellow}"
    textColor: "{colors.signage-navy}"
    rounded: "{rounded.tag}"
    padding: "3px 9px"
  ecg-measure-strip:
    backgroundColor: "{colors.ecg-paper}"
    textColor: "{colors.ecg-ink}"
    typography: "{typography.measure}"
    padding: "6px 8px 5px 10px"
  next-plate:
    backgroundColor: "{colors.wing-methode}"
    textColor: "{colors.enamel-white}"
    rounded: "{rounded.plate}"
    padding: "18px 22px"
---

# Design System: Onde par onde

## Overview
**Creative North Star: "La signalétique de l'hôpital"**

The app is the hospital the student already walks every day. Each workshop is a wing with its own colour plate, the navy route strip is the corridor sign that says where you are and what comes next, and the yellow plates are the arrows that point from a wave on the tracing to the part of the heart that makes it. The work areas stay calm and legible so a student can read an ECG one-handed on a phone between two patients.

The tracing itself is never restyled: ECG paper stays pink millimetre paper with black ink, simulated or real, because that is what students meet on the ward. The 3D heart and the 3D patient are real anatomy (BodyParts3D), drawn with enamel-like surfaces and lit only by the electrical activity being taught.

Rejected: the white-card medical app with a blue primary button and a cartoon heart; the neon monitor look; glass, gradients as decoration and soft-shadowed card grids.

**Key Characteristics:**
- Seven wing colours, each confined to its own workshop's plate, tab and wing-owned controls.
- One reserved overlay colour (annotation yellow) for pointers, cursors, calipers, sound playhead and focus.
- Flat enamel plates: no borders, no drop shadows; hierarchy from plate colour and the type scale.
- One signage face (Signika) for everything; a monospace only for measured values.
- Real ECG paper and real anatomy as the subject matter.

## Colors
A committed signage palette: navy shell and ink on a corridor-grey ground, seven wing colours, one reserved yellow, and real ECG paper.

### Primary
- **Signage Navy** (#0e2a47): the shell (route strip), body ink, primary buttons, selected states that are not overlays.
- **Wing colours**: Machine blue (#3c5a99), Cœur red (#c8102e), Méthode teal (#00796f), Atlas blue (#1f4e9c), Entraînement amber (#b35f00), Supra violet (#6a3d9a), Cas plum (#a23b63). Exposed as `--wing` inside each `#view-*`; used on that workshop's wing plate, its route tab, the arrow plate leading to it, section number tiles and wing-owned pressed controls.

### Secondary
- **Annotation Yellow** (#ffc72c) with navy text: annotation plates on tracings and on the 3D heart, cursors and playheads, caliper readout, lit electrodes, the lead-axis arrow on the 3D patient, pressed toggles, text selection and the focus ring.

### Neutral
- **Corridor** (#e9eeec): page ground. **Enamel White** (#ffffff): plates and work surfaces. **Corridor Shade** (#dde5e3): segmented controls and secondary plates. **Navy Soft** (#445e78): secondary text (darkened to #2f4458 on the machine panel for contrast). **Line Grey** (#c3cfd0): input outlines only.
- **ECG Paper** (#fff5f3), grid minor (#f6c9c3), grid major (#e58f88), ink (#121417): the paper; the app has a single light theme (`color-scheme: light`), no dark mode.

### Device materials (workshop 1 only)
- **Cart plastic** (#f3f4f1 → #d3d7d1 vertical gradient), **bezel** (#1d2428), **phosphor screen** (#06120e with trace #52f0a2), **membrane keys** (#f4f5f2 → #dde1dc, LED off #8f999e, LED on #2fbf6e): the electrocardiograph is drawn as the real object, so its materials live only inside `.device` and never leak into the interface.

### Named Rules
**The Reserved Yellow Rule.** Annotation yellow only ever points at something (annotation, cursor, caliper, playhead, lit electrode, focus). It never fills chrome and never touches the tracing ink.

**The Wing Rule.** A wing colour appears only inside its own workshop (plate, tab, arrow plate toward it, pressed wing controls). It never becomes a page-wide accent.

**The Paper Is Paper Rule.** The ECG grid and ink keep their real colours everywhere they appear.

## Typography
**Display / Body / Label Font:** Signika (Google Fonts, variable 300–700), a wayfinding face: low contrast, wide counters, legible at a distance and on small screens.
**Measure Font:** Overpass Mono, tabular numerals, only for measured values (intervals, axes, rates, time readouts).

### Hierarchy
- **Display** (700, clamp(1.9rem, 4.2vw, 3.3rem), 1.08, -0.012em): wing plate titles.
- **Headline** (700, 1.6rem): case titles, panel titles.
- **Title** (600, 1.28rem): section titles, numbered with a wing tile when the content is a sequence.
- **Body** (400, 17px / 16px on phones, 1.55, measure ≤ 64–68ch).
- **Label** (600, 0.86rem): control labels, category tags placed below headings.
- **Measure** (Overpass Mono 500, 0.8rem, tnum): ECG measurement strip, monitor readouts, caliper.

## Layout
- Container max 1320px with 16px side padding (safe-area aware). Sticky navy route strip on top; on phones it scrolls horizontally and keeps the current wing in view.
- Each workshop opens with a wing plate (full bleed on phones) and ends with an arrow plate to the next wing (44px above it).
- Two-column work areas on desktop (atlas 290px index + main; method 250px steps + main; heart/trace split), single column under 900px. Breakpoints: 1100px, 900px, 680px, 420px.
- Spacing rhythm: 6 / 10 / 16 / 22 / 44px; more space above a heading than below.

## Elevation & Depth
Flat. Plates are tonal layers (corridor → enamel white → corridor shade), with no borders and no drop shadows. The only shadows are physical: the ECG device body (`0 16px 36px -24px rgba(14,42,71,0.55)`), device keys (`0 2px 0 rgba(14,42,71,0.3)`), and the 1px navy outline around yellow plates. Depth lives in the 3D scenes, lit by an environment map and one key light.

## Shapes
Enamel plates at 6px radius, tags and annotation plates at 4px, the ECG device at 12px. Number tiles are squares with 4–6px radius (never circles). No pills, no one-sided border bars. Hairlines on the tracing (calipers, leader lines) are drawn at one device pixel.

## Components
- **Route strip (navigation):** navy bar; each tab is a tinted wing plate with a square number tile; the current tab fills with its wing colour and gets a 3px yellow outline. GSAP: the entered wing plate paints itself left to right (clip-path, expo) and its contents settle; skipped under reduced motion.
- **Wing plate:** wing colour, white number tile with the workshop number, title and lede in white.
- **Arrow plate:** full-width plate in the next wing's colour, small reason line, workshop name, arrow that nudges right on hover.
- **Buttons:** navy primary (44px min height), ghost with a 2px navy inset outline; hover takes the wing colour; active scales to 0.97.
- **Segmented controls and toggles:** corridor-shade track, pressed segment in navy; on/off toggles turn yellow when on.
- **Annotation plates (canvas and 3D):** yellow, navy text, 1px navy outline, leader line to the zone; stacked upward when they collide.
- **ECG measurement strip:** printed on the paper above every 12-lead tracing (rate, PR, QRS, QT/QTc, P/QRS/T axes, speed and filter), with the "Bruits du cœur" button that plays heart sounds and runs a yellow playhead on the rhythm strip.
- **3D heart / 3D patient:** real anatomy, enamel material, depolarisation as red fill with a pale front, repolarisation blue; yellow plates with leader lines; tool buttons top-right (Repères, Transparence, Face / Corps, Thorax, Profil gauche, Côtes).
- **Fiche blocks:** white plates; the trap block on a yellow wash; the takeaway block in navy.

## Do's and Don'ts
### Do:
- **Do** use `--wing` for anything that belongs to the current workshop, and only there.
- **Do** keep annotation yellow (#ffc72c) for overlays that point at something, with navy text and a 1px navy outline.
- **Do** keep ECG paper pink (#fff5f3, grid #f6c9c3 / #e58f88) and ink black wherever a tracing appears.
- **Do** put category tags below the heading, as small 4px plates.
- **Do** draw icons as authored SVG in one stroke weight (2px).

### Don't:
- **Don't** add eyebrow labels above headings, section kickers or numbered markers unless the content is a real sequence.
- **Don't** add borders plus shadows to plates, or one-sided coloured bars on boxes.
- **Don't** use monospace for anything that is not a measured value.
- **Don't** use yellow as a decorative accent or a wing colour outside its workshop.
- **Don't** use emoji or Unicode glyphs as icons.
- **Don't** add a dark mode: the app is light only by decision of the product owner.
