# CASES Poster Day physiology slides

Lab 2 (Physiology) slides for the CASES School Poster Competition hub day at Plymouth Marjon University, presented by Dr Matthew Ellis. Live at https://tommyebright.github.io/cases-physiology-deck/

- `index.html` holds all 15 slides. Each slide is a `<section class="slide">` with speaker notes in `<aside class="notes">`.
- `assets/deck.css` and `assets/deck.js` are the CASES deck engine copied from `cases-poster-deck`, with physiology slide styles added at the end of the CSS.
- `assets/widgets.js` adds the slide widgets: `scatter` (squad scatter graph), `rdemo` (three example relationships) and `fv` (force-velocity and power sliders), plus the timer and quiz from the poster deck.
- `assets/squad.js` is the example squad of 24 made-up athletes, with peak power from a 6 s Wattbike sprint. The same data is built into `../CASES_Physiology_Lab.html`, so change both together.
- `img/qr-physiology-lab.svg` and `img/qr-pulse-lab.svg` are QR codes for the lab and for Pulse Lab (`/pulse-lab/?mode=trends`).
- `presenter.html` is the presenter view (press S on the slides).

Embed in Canvas with a 16:9 wrapper:

```html
<div style="position: relative; width: 100%; height: 0px; padding-top: 56.25%; overflow: hidden;"><iframe style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0;" src="https://tommyebright.github.io/cases-physiology-deck/" title="CASES Physiology Workshop Slides" loading="lazy" allowfullscreen="allowfullscreen" allow="fullscreen"></iframe></div>
```
