# Segment to Moment

Two parts, on a real walking stance.

**Part 1, Segment to Moment** (`index.html`, 11 steps): moments as F × d (interactive lever), the ground reaction force and centre of pressure, moment arms at each joint, segment parameters (mass, centre of mass, moment of inertia from de Leva, 1996), accelerations from markers by central differences, free-body diagrams of the foot, shank and thigh with the numbers at every frame, why segment mass and motion matter, matched filtering, and what net moments can and cannot tell you.

**Part 2, Moment to Power** (`power.html`, 8 steps): segment angles (atan2), joint angles and conventions, angular velocity, joint power P = M × ω with the generation/absorption sign matrix, reading power bursts (A1, A2, etc.), work as the area under power (trapezium rule, positive and negative), normalising and the support moment, and a summary table of every variable.

Each step has a quick check and "If you're stuck" help.

The numbers come from Joint Moment Analysis's own `invdyn.js` (data/walk.json; BMC repository walk1, Marcos Duarte, CC BY 4.0).
