# Position to Motion

A step-by-step explanation of how position becomes velocity and acceleration, for first-year students (and as a recap in Years 2 and 3). Companion to Kinematic Analysis (`../video-analyser/`), in the same way Force to Motion partners Force Analysis.

Runs in the browser, works offline once loaded, nothing is uploaded.

## The three parts
1. **100 m sprint** (Usain Bolt, 9.58 s, Berlin 2009): position from 10 m splits, velocity = Δs ÷ Δt per section, plotting at the middle of the section, acceleration = Δv ÷ Δt, reading the race, and working backwards (area under velocity = distance).
2. **Joint angle** (right knee, one running stride, 150 Hz): the angle frame by frame, angular velocity by central difference, the noise problem in raw angular acceleration, filtering (cut-off slider), and what + and − mean.
3. **How they relate**: slope = next graph (tangent), peak or trough → zero, peak velocity → zero acceleration, steepest → biggest, signs, negative acceleration ≠ slowing down, summary.

Each step has one plain sentence, the equation, the numbers at the cursor (drag on the graph, use the slider, or the arrow keys), a quick check, and two levels of help. Links work, e.g. `index.html#knee-4` opens the filtering step.

## Method
Sprint: times are from the gun; the first section starts at the end of the reaction time (0.146 s), where velocity is taken as 0. Each section velocity is plotted at the middle of its time (Winter, 2009), and acceleration is the change between consecutive middles, plotted halfway between them.

Knee: angular velocity and acceleration by central differences, (y[i+1] − y[i−1]) ÷ 2Δt. Filter: 2nd order Butterworth run forwards and backwards, cut-off corrected for two passes (÷ 0.802), ends padded by odd reflection. This matches Kinematic Analysis (default 8 Hz). Knee angle here is flexion, 0° = straight; Kinematic Analysis gives 180° = straight by default, which flips the signs (explained in the tool).

## Data
- Sprint splits: Graubner, R. and Nixdorf, E. (2011) Biomechanical analysis of the sprint and hurdles events at the 2009 IAAF World Championships in Athletics. *New Studies in Athletics*, 26(1/2), 19–53. Splits 1.89, 2.88, 3.78, 4.64, 5.47, 6.29, 7.10, 7.92, 8.75, 9.58 s; reaction time 0.146 s.
- `data/knee.json`: right knee flexion angle from OpenSim inverse kinematics of unfiltered 3D marker data (150 Hz), one stride of overground running at about 2.7 m/s. Right foot contact 0.057 to 0.297 s from the force plate. Source: Duarte, M., Notes on Scientific Computing for Biomechanics and Motor Control (BMC), https://github.com/demotu/BMC (`data/opensim/Mod&Sim2018`), CC BY 4.0.
