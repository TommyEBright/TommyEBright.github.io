# Joint Moment Analysis

Net joint moments and powers at the ankle, knee and hip from marker positions and a force platform: 2D (sagittal plane) inverse dynamics, in the browser. Part of the Marjon biomechanics tools; the how-it-works companion is [Segment to Moment](../joint-explainer/).

## Inputs
- **Markers**: a Kinematic Analysis coordinates export (`<marker>_x_m`, `<marker>_y_m`), a TRC file (Qualisys, Vicon, OpenSim; forwards and up axes found from the data), or any table with a time column and x/y columns per marker. Hip (greater trochanter), knee (lateral femoral epicondyle), ankle (lateral malleolus), heel and toe; ASIS/PSIS or shoulder for hip angle and power.
- **Force**: BioWare text, QTM, `.forces`, or any table with forces and centre of pressure. Vertical, forwards and COP columns are found from the data and can be chosen in Setup.
- Files with the same name start are paired (`Run1_markers.csv` + `Run1_force.txt`).
- BioWare exports with several plates are split by their `Device:` row (columns become e.g. `Fz (FP3)`); BioWare's horizontal forces act on the plate, so they are reversed for the person.

## Markers and views (v1.2)
- **Minimum**: hip, knee and ankle. Heel and toe add the foot (ankle angle and power); toe alone gives Dempster's ankle-to-toe foot; with neither, the foot is massless (ankle moment = ground force about the ankle). Shoulder (or ASIS/PSIS) gives the hip angle and power. Shoulder, elbow and wrist add the arm (upper arm, and forearm with hand; Dempster in Winter, 2009): elbow and shoulder moments from the arm's own motion.
- **Sagittal** (side view, as before) or **frontal** (front or back view: choose the leg and where the camera was). Frontal uses the side-to-side force and centre of pressure, x lateral for that leg; internal hip and knee abductor and ankle evertor moments positive (knee abductor = the external knee adduction moment), hip abduction and knee abduction (valgus) positive.
- **From Kinematic Analysis**: Export → "Open in Joint Moment Analysis" passes the trial's coordinates and force file across through the browser's storage on this site (nothing is uploaded) and reads the lining up done there.

## Movements
- **Stance** (walking, running, cutting): foot contact to toe-off.
- **Jump from the plate** (v1.1, found automatically when the foot is on the plate at the start and then leaves it): every plate's vertical force is added up for the whole body, and the start of movement (bodyweight ± 5 SD − 30 ms; Owen et al., 2014), unweighting, braking, propulsion, take-off, landing and the lowest point after landing are found as in Force Analysis. Results: jump height (take-off velocity), phase durations, countermovement depth; each joint's peak moments, angle at the lowest point, peak power in braking and propulsion, negative work (unweighting and braking; landing), positive work in propulsion and each joint's share of it (Hubley and Wells, 1983); and a work–energy check (both legs' net joint work in propulsion against the energy the centre of mass gains).
- Lining up: same clock, or at foot contact, take-off or landing (enter the frame), or a set shift in ms.

## Steps
1 · Setup (body mass, segment parameters, matched cut-off, marker roles, force columns, COP origin, sync, and a check that the COP sits under the foot and the force agrees with the hip's acceleration) · 2 · Events · 3 · Results (peak moments, powers, work, angles, support moment; curves with the GRF × moment arm estimate) · 4 · Compare (by condition) · 5 · Figure (PNG/SVG) · 6 · Export (continuous, results, project). Go deeper: Segment by segment (every term at the cursor) and Filtering (matched vs unfiltered force).

## Method
Robertson et al. (2014) ch. 5 Newton–Euler from the ground up; de Leva (1996) or Dempster/Winter (2009) segment parameters (radius of gyration about the mediolateral axis); markers and force filtered at the same cut-off (2nd order Butterworth, dual pass, Winter's correction; Bisseling and Hof, 2006; Kristianslund et al., 2012); central differences; moments reported plantarflexor/extensor positive; power = M × ω.

## Validation (`js/invdyn.js`)
- Independent Python implementation (SciPy filtfilt, NumPy): identical to 1e-10 % on the demo.
- Known answer: an analytic leg motion and ground force, exact moments from moments about each joint of everything below it (a different formulation), unfiltered at 1000 Hz: within 0.0001 %.
- Countermovement jump demo (v1.1): matches an independent Python implementation to within 1% for every result (differences only from which frame counts as the last one on the plate), and both legs' joint work in propulsion is 97–104% of the energy the centre of mass gains.
- Demo values are typical of walking (peak plantarflexor 1.56 N·m/kg, ankle push-off power 3.5 W/kg, knee extensor 0.45 N·m/kg).

## Demo data
Walking trial `walk1`, BMC repository (Marcos Duarte, CC BY 4.0): 150 Hz motion capture, 450 Hz force plates. Body mass (75 kg) estimated from the force plates over a stride.

Drop landing from the front (v1.3.2): a single-leg drop landing on the left leg from our lab, filmed from the front at 200 Hz, landing on Kistler plate FP2 (BioWare, 1000 Hz). Markers on the ASIS, proximal third of the thigh, both femoral epicondyles, both malleoli and the foot, tracked automatically from the video. Knee and ankle are the midpoints of the lateral and medial markers; the ASIS stands in for the hip (it sits above and lateral to the hip joint centre, so the hip moment and knee frontal-plane angle are approximate; the knee moment does not depend on it). Calibrated on the plate's 0.40 m front edge, scaled to the plane of the leg (about 30 cm further back, camera about 4 m from the edge: 300.5 px/m). Video and force had separate clocks and are lined up at foot contact (video frame 570, the first frame the foot markers slow; force above 10 N). The plate's side-to-side axis points to the left of the picture, so the centre of pressure direction is set to Flipped: across the four trials recorded, the centre of pressure then sits a consistent 0.5–1.6 cm lateral to the ankle joint centre in quiet standing, whereas the other way round it would wander from about 1 cm medial to 8 cm lateral. Settings: frontal plane, left leg, camera in front, external moments, de Leva, 15 Hz matched cut-off, 10 N threshold. Peak external knee adduction moment 0.71 N·m/kg, abduction 0.08 N·m/kg; checked against a quasi-static GRF × moment-arm calculation in Python.
