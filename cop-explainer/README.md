# Force to Footprint

How a force plate finds the centre of pressure (COP), step by step, with real data. The companion explainer to **COP Analysis** (`../cop-analyser/`), in the same way that Force to Motion goes with Force Analysis.

Runs in the browser, works offline once loaded, nothing is uploaded.

## Steps
1. **What COP is**: a foot on a plate from above; drag the COP and the heel and forefoot pressure and the four sensor readings change, while the total force stays the same.
2. **How the plate works it out**: the COP as the force-weighted average of the sensor positions, which is the same as moment ÷ vertical force (COP front–back = Mx ÷ Fz, side to side = −My ÷ Fz), with the sums for the dot's current position. In the real files BioWare's exported COP equals these at every sample.
3. **A real foot contact**: force and the exported COP against time for the standing foot in a kick, with the COP on the foot from above; scrub through heel strike to toe-off.
4. **Why the start and end go wild**: COP = moment ÷ force, so a small force blows up small errors. A threshold slider (1–40% of body weight) shows the part kept and the front–back range of the raw COP. COP Analysis uses 20% (Bobbert and Schamhardt, 1990; Schmiedmayer and Kastner, 1999), the longest stretch, then a 15 Hz low-pass filter.
5. **Measuring the path**: front–back and side-to-side excursion, path length (summed step by step, shown building up) and mean speed, for the chosen kick.
6. **COP is not the centre of mass**: quiet standing as an inverted pendulum (Winter, 1995), COP = COM − (h ÷ g) × COM acceleration; the COP moves further and faster than the COM it controls. Side view sway exaggerated ×8.
7. **Comparing conditions**: the four kick paths from above with a table, then a link to COP Analysis.

Each step has a figure, plain sentences, an "If you're stuck" hint with worked numbers, and a quick check.

## Data
`data/kicks.json`: the four COP Analysis demo trials (instep, laces, curler, outside of the boot; one player, body weight 599.1 N, Kistler 9286BA at 1000 Hz), from 150 ms before foot contact to 150 ms after toe-off, every sample: Fz, Fy, Mx, My and BioWare's COP (Ax, Ay). Processing matches COP Analysis, so the values agree with it.

## Files
`index.html`, `css/style.css` (Force to Motion's stylesheet plus a few additions), `js/app.js`, `data/kicks.json`, `sw.js` (offline; bump `VERSION` after any change), `manifest.webmanifest`, `icons/`.

Created by Dr Tommy Bright, Senior Lecturer in Sports Biomechanics, Plymouth Marjon University.
