# Force to Motion

A step-by-step explanation of how force platform data become net force, acceleration, velocity, displacement and jump height, for first-year students. Countermovement jump and squat jump. Companion to Force Analysis (`../force-analyser/`).

Runs in the browser, works offline once loaded, nothing is uploaded.

## The steps
1. What the force platform measures
2. Weigh the person (W = average force while still, m = W ÷ g)
3. Net force (F_net = F − W)
4. Acceleration (a = F_net ÷ m)
5. Velocity (trapezoid rule, with the area under the acceleration curve shaded up to the cursor)
6. Displacement (the same again)
7. Find the phases (from velocity)
8. Jump height (h = v_TO² ÷ 2g, with flight time and displacement as checks)

Each step has one plain sentence, the equation, the jump's own numbers at the cursor (drag on the graph, use the slider, or the arrow keys), a quick check question, and two levels of help ("If you're stuck", then "Still stuck? Show me with this jump").

Links to a jump and step work, e.g. `index.html#sj-5` opens the squat jump at step 5.

## Method
Both jumps: bodyweight is the mean force during the still period before the jump (standing for the CMJ, in the held squat for the SJ). Velocity and displacement are found by forward integration (trapezoid rule) from the start of that still period, where both are zero. This matches Force Analysis. Start of movement: bodyweight ± 5 SD of the weighing, minus 30 ms (Owen et al., 2014). Take-off and landing: force crossing a threshold from the empty plate.

## Data
`data/*.json`: real jumps on two force platforms (summed), 1000 Hz, plate offset removed. `weigh`, `onset`, `TO` and `LD` are sample indices. The CMJ (725 N) and SJ (760 N) are different participants.
