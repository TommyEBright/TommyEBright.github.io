# Joint Moment Analysis

Net joint moments and powers at the ankle, knee and hip from marker positions and a force platform: 2D (sagittal plane) inverse dynamics, in the browser. Part of the Marjon biomechanics tools; the how-it-works companion is [Segment to Moment](../joint-explainer/).

## Inputs
- **Markers**: a Kinematic Analysis coordinates export (`<marker>_x_m`, `<marker>_y_m`), a TRC file (Qualisys, Vicon, OpenSim; forwards and up axes found from the data), or any table with a time column and x/y columns per marker. Hip (greater trochanter), knee (lateral femoral epicondyle), ankle (lateral malleolus), heel and toe; ASIS/PSIS or shoulder for hip angle and power.
- **Force**: BioWare text, QTM, `.forces`, or any table with forces and centre of pressure. Vertical, forwards and COP columns are found from the data and can be chosen in Setup.
- Files with the same name start are paired (`Run1_markers.csv` + `Run1_force.txt`).

## Steps
1 · Setup (body mass, segment parameters, matched cut-off, marker roles, force columns, COP origin, sync, and a check that the COP sits under the foot and the force agrees with the hip's acceleration) · 2 · Events · 3 · Results (peak moments, powers, work, angles, support moment; curves with the GRF × moment arm estimate) · 4 · Compare (by condition) · 5 · Figure (PNG/SVG) · 6 · Export (continuous, results, project). Go deeper: Segment by segment (every term at the cursor) and Filtering (matched vs unfiltered force).

## Method
Robertson et al. (2014) ch. 5 Newton–Euler from the ground up; de Leva (1996) or Dempster/Winter (2009) segment parameters (radius of gyration about the mediolateral axis); markers and force filtered at the same cut-off (2nd order Butterworth, dual pass, Winter's correction; Bisseling and Hof, 2006; Kristianslund et al., 2012); central differences; moments reported plantarflexor/extensor positive; power = M × ω.

## Validation (`js/invdyn.js`)
- Independent Python implementation (SciPy filtfilt, NumPy): identical to 1e-10 % on the demo.
- Known answer: an analytic leg motion and ground force, exact moments from moments about each joint of everything below it (a different formulation), unfiltered at 1000 Hz: within 0.0001 %.
- Demo values are typical of walking (peak plantarflexor 1.56 N·m/kg, ankle push-off power 3.5 W/kg, knee extensor 0.45 N·m/kg).

## Demo data
Walking trial `walk1`, BMC repository (Marcos Duarte, CC BY 4.0): 150 Hz motion capture, 450 Hz force plates. Body mass (75 kg) estimated from the force plates over a stride.
