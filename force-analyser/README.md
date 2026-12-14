# Force Analysis

Force–time analysis of jumps from your own force platform files. A free teaching and analysis tool for sport and exercise biomechanics, and the sibling of Kinematic Analysis.

It runs entirely in the web browser. Files are opened from the user's own device and are never uploaded. It can be installed as an app on laptops, tablets and phones, and works offline once loaded.

## What it does

- **Any force–time data.** Choose what the trial is: a countermovement, squat or drop jump, walking, running, landing, isometric (e.g. IMTP), or any force–time data. The tool guesses from the file and the student can change it.
- **Jumps** are analysed automatically as before (events, phases, integration to velocity and displacement, jump height, RSI and so on), with every event editable.
- **Everything else is worked out from points the student marks by hand** on the graph: click near the moment, zoom to the cursor to see every sample, step with the arrow keys, press the point button (e.g. Foot contact, Toe-off, Touchdown, Onset). Windows are made between the points, and students can add their own between any two points.
  - **Walking:** per contact and per plate, contact time, first and second peaks, mid-stance minimum, loading rate, vertical impulse, peak braking and propulsive force and impulse; double support.
  - **Running:** contact time, impact and active peaks, loading rate (20–80%), vertical, braking and propulsive impulses; flight and step time.
  - **Landing:** peak landing force, time to peak, loading rate, impulse in the first 100 ms, time to stabilise, net impulse.
  - **Isometric (IMTP):** found automatically, as in the Coventry IMTP template (Tallis): baseline = the latest steady 1 s of pre-tension before the pull; onset = first sample above its mean + 5 SD (population SD); end of pull = where force falls back below that level. All three are points that can be moved. Results: pre-tension (baseline − bodyweight; high if over 200 N), steadiness (5 SD; poor if over 40 N), peak force (absolute, net of bodyweight, relative N/kg), time to peak, length of pull, force at 50–250 ms (absolute, net, relative), RFD 0–50 to 0–250 ms, peak RFD (20 ms), impulse and net impulse 0–50 to 0–300 ms, and left vs right at peak force when both plates are loaded (after the Hawkin Dynamics metric list). Bodyweight comes from the typed mass, still standing marked on the plate, or the body weight stored in the file (with a warning if it is BioWare's default of 800 N). Checked against the template on three real trials: onset, pre-tension, peak and force at 100–250 ms match exactly.
  - **Any:** for each window and any force (total, each plate, Fx, Fy), duration, peak, time of peak, minimum, mean, impulse, net impulse and mean RFD.
- **Horizontal forces:** for walking and running the student says which force is front–back and which way is forwards (guessed from the data, then remembered).
- **Merged files:** a file with several sets of columns from the same plate (e.g. BioWare "several files merged into one") can be split into separate trials in one click, then compared.
- **One version for everyone:** the Year 1/2/3 levels are gone. Every result has a "how was this worked out" line with the trial's own numbers.
- **Simpler layout,** matching Kinematic Analysis: 1. Setup, 2. Points (or Events for jumps), 3. Results, Compare trials, Export, with Filter and Force to displacement under "Go deeper".
- **4. Figure:** a figure builder. Force over time (total, each plate, horizontal, bodyweight line, threshold, phase or window shading, event lines, phase names, net impulse shading); force, acceleration, velocity, displacement and power stacked (jumps); or several trials of the same jump on top of each other, lined up at take-off or the start of movement, with mean ± SD; or **force against displacement** during propulsion, with countermovement, squat and drop jumps on the same graph, a dot at the start of the push and the work (area under the curve) shaded and given in the legend. This is the Bobbert et al. (1996) way of showing why a CMJ goes higher than an SJ from the same depth. Units, size, labels, line thickness, text size and colour-blind-safe colours can be changed. Saves a PNG (three times the size shown) or an editable SVG.
- **Take-off and landing threshold from each trial:** the trial is first analysed with the fixed 20 N threshold to find a period with nobody on the plate (flight, after take-off in a standing long jump, or before touchdown in a drop jump). Its mean (the plate's offset) is taken off every sample, and the threshold becomes 5 × its SD (3 to 50 N). If that fails, the fixed threshold is used. A fixed threshold can still be chosen in Setup.
- **Trial bar** (v2.9.3) above the force–time graph: switch to any trial in the session (drop-down or ‹ ›) without scrolling up, and tick other trials to draw their force on the same graph, lined up at take-off, the start of movement (touchdown in a drop jump), the start of the first window (other data) or the start of each recording.
- **Compare trials** (v2.9) works in four numbered steps. 1: tick the trials. 2: say which go together: each trial on its own, all together, participant, condition, trial type, or **my own groups** (type a name per trial, e.g. Left and Right, or fill them in from the file names). 3: the graph: every trial, group means, group means ± SD, or every trial with the group mean ± SD; force (N, N/kg or bodyweights), acceleration, velocity, displacement or power; any two events, with one-click presets (start of movement to take-off, braking and propulsion, propulsion only, whole jump including landing, landing); in seconds lined up at either event, or time-normalised (0–100%). The graph is drawn by the figure builder, so it saves straight to PNG or SVG exactly as shown, and can be fine-tuned in 4. Figure (size, font, colours, axis limits, title). 4: the results table with group mean ± SD. Session CSVs include the group.
- **Exports:** continuous CSV, results CSV, points CSV, time-normalised windows, PNG graph, Word report, whole-session CSVs and a project file.

## 10/5 repeated hop test (v2.10)

Chosen automatically when the file name says HOP, 10-5, rebound or RJ, or when a jump is followed by four or more short contacts. The participant stands still, does one countermovement jump, then about 10 hops as high as possible with as little time on the ground as possible, and finishes standing.

- The first jump is analysed as a CMJ (weighing, start of movement, and the contact threshold from its flight). It is shown but not counted as a hop.
- Every contact after it that is followed by a flight is a hop: contact time (landing to take-off), flight time (take-off to the next landing), jump height from flight time (g t² / 8), RSI = flight time / contact time (as Hawkin Dynamics), RSI from jump height (m/s, Flanagan and Comyns, 2008) and peak force. The landing at the end is the finish, not a hop. A burst of force in the air that never reaches half of bodyweight is the plate ringing after take-off, not a contact.
- Summary: the **10/5 RSI** (mean of the best 5 hops by RSI), best RSI, mean of the best 3 and of every hop, and contact time, flight time, jump height and peak force for the best 5. Each hop is listed in a table (best 5 starred), and every hop's values are in the results and session CSVs.

## Reflexive eccentric squat (v2.10)

Chosen automatically when the file name says RES, reflexive or drop squat. The participant stands still (with or without dumbbells), drops as fast as possible on a cue, stops as hard as possible and holds still.

- **System weight** is the weighing before the drop: the participant plus any dumbbells, because they move together. Acceleration, velocity, displacement and every relative result (N/kg, × system weight) use it.
- Start of movement as in a CMJ (system weight − 5 SD, worked back from the lowest force, then 30 ms earlier). Velocity and displacement from rest at the start of movement.
- **Unweighting** (the drop) ends at peak downward velocity. **Braking** ends where velocity is back to 5% of its peak: while holding still, velocity hovers a few cm/s either side of zero (small errors in the system weight add up), so an exact zero crossing can come long after the stop. **Holding still** runs until force stays within 5% of the system weight for 0.5 s.
- The lowest force is usually a plateau near 0 N (close to free fall) lasting about 100 ms. RFD and time to peak force start where force leaves it: the last sample within 20 N (or 2% of the system weight) of the lowest force, or of 0 N if it dipped below zero.
- Results: peak braking force (absolute, above system weight, N/kg), the impact peak (first 50 ms of the rise) and the active braking peak (after 50 ms), time to peak force, peak and mean deceleration, braking duration, impulse, distance, power and stiffness, drop depth; RFD to peak, 0–50 and 0–100 ms and peak RFD (steepest 20 ms); unweighting duration, minimum force, time at the lowest force, peak downward velocity; time to stabilise; left vs right when the plates are marked left and right.

File names like `Sam_RES_40_DROP_3.txt` now fill in the participant (Sam), condition (RES 40 DROP) and trial (3).

## Plyometric push-up (v2.11)

Chosen automatically when the file name says push-up, press-up, PPU or plyo push. Hold a still plank, lower, push up hard so the hands leave the plates, and land.

- **Plates:** best with a plate under each hand and one under the feet. The feet plate is the one marked *Use: feet (push-up)* in Setup → Plates, or else the plate that stays loaded while the others drop to zero. Mark the hand plates *left* and *right* to name the sides.
- **Hands + feet (two-force-platform method):** hands + feet = the whole body's vertical force, so body weight comes from the still plank and the centre of mass is integrated as in a CMJ (Sha and Dai, 2021).
- **Hands only (one-force-platform method):** type the body mass. The feet are assumed to keep the force they carried in the plank, which overestimates velocity and power because the feet unload during the push (by about 50% in Sha and Dai, 2021). Hand forces and flight time are unaffected. A warning says so.
- **Events:** start of movement (as a CMJ, on the whole-body force), peak downward velocity, lowest point (velocity = 0), take-off and landing when the force under the hands crosses the threshold (5 SD of the centre of the flight), and the lowest point after landing.
- **Results:** flight time (no height from flight time: the body pivots about the feet), centre of mass take-off velocity, time to take-off, peak hand force, peak whole-body force, peak power; body weight, the hands' share of it in the plank, and the mean feet force during the push; lowering (unweighting duration, minimum hand force, peak downward velocity, braking duration and impulse, countermovement depth, hand force at the start of the push); push (duration, mean hand force, hand impulse, net propulsive impulse, mean power, peak velocity, push distance, peak hand RFD); landing (peak hand force, time to peak, loading rate, landing velocity, duration); left vs right hand (push impulse, peak push force, peak landing force).
- **Demo:** three push-ups from our lab (Kistler plates, 1000 Hz): two with hands and feet on plates, one with the hands only (body mass 76.4 kg typed in, from the other two). The hand-only trial's take-off velocity (0.83 m/s) is about 50% higher than the two with the feet measured (0.54 and 0.55 m/s), as Sha and Dai found.

Sha, Z. and Dai, B. (2021) The validity of using one force platform to quantify whole-body forces, velocities, and power during a plyometric push-up. *BMC Sports Science, Medicine and Rehabilitation*, 13(1).

## Standing long jump

Chosen automatically when the file name says SLJ (or SBJ, long jump, broad jump), or when a countermovement jump has a big forwards push and no landing on the plate. The vertical force is analysed exactly as a CMJ (weighing, start of movement, unweighting, braking, propulsion), except that the start of movement is found by working back from the lowest force of the countermovement, so a wobble while balancing on one leg is not taken as the start. For each loaded plate the forwards force is Fx or Fy, whichever has the biggest impulse before take-off, signed so forwards is positive, less its value while standing still. Horizontal velocity is integrated from rest at the end of the still standing (the lean and arm swing push forwards before the vertical countermovement starts).

Results: horizontal and vertical take-off velocity, resultant take-off velocity, take-off angle, rise of the centre of mass, time to take-off; horizontal net, propulsive and braking impulse, peak and mean horizontal force, peak horizontal power, peak and mean total power; peak resultant force, force angle at peak and mean force angle, ratio of forces, horizontal to vertical impulse ratio; all the CMJ phase results; left vs right (including horizontal impulse) when the plates are marked left and right. A single-leg jump (one plate loaded) is noted. Jump distance is not given: measure it with a tape. Centre of pressure needs moment channels, which BioWare files exported with forces only do not have.

## Consistent names
The same quantity has the same name (and the same column in Compare and the CSVs) in every jump and test: the length of a phase is always *<phase> duration* (unweighting, braking, propulsion, landing, pull); *time to take-off*, *flight time* and *ground contact time* are the whole-event times; forces are *peak/mean braking* or *propulsive force*; impulses are *braking/propulsive impulse (net)*; *force at the start of propulsion* is the force where the push upwards begins (velocity zero) in every jump; *countermovement depth* is the lowest point of the centre of mass in a CMJ or drop jump; *loading rate (landing to peak)* in jumps and landings. In a squat jump the push is the whole jump, so propulsion duration equals time to take-off and both are given.

## Results by jump

| | CMJ | Squat jump | Drop jump |
|---|---|---|---|
| Outcome | Jump height (take-off velocity and flight time), take-off velocity, flight time, time to take-off, RSImod, peak force, peak power | Jump height (both), take-off velocity, flight time, time to take-off, RSImod, peak force, peak power | Jump height (both), take-off velocity, flight time, ground contact time, RSI, peak force |
| Phases | Unweighting: duration, minimum force, peak downward velocity, impulse. Braking: duration, peak and mean force, impulse, RFD, depth, peak braking power. Propulsion: duration, force at the start of propulsion, peak and mean force, impulse, mean power, peak velocity, push-off distance, work done | Propulsion: duration, force at the start of propulsion, peak and mean force, impulse, mean power, peak velocity, push-off distance, work done, time to peak force, RFD 0–50, 0–100 and 0–200 ms, countermovement check | Touchdown velocity, effective drop height. Braking: duration, peak force (the impact peak), impulse, mean force, countermovement depth, vertical stiffness. Propulsion: duration, force at the start of propulsion, peak and mean force, impulse, peak power |
| Landing | Peak landing force, time to peak, loading rate, landing duration and depth, landing velocity | as CMJ | as CMJ |
| Left vs right | Braking and propulsive impulse, peak force, peak landing force | Propulsive impulse, peak force, peak landing force | Braking and propulsive impulse, peak force, peak landing force |

## Demo trials

- **Demo: CMJ** is the BioWare sample countermovement jump (one plate, 250 Hz). The Kinematic Analysis demo CMJ is built from this jump, so students can measure the same jump with both tools.
- **Demo: countermovement jumps from our lab** (v2.9.5): a normal and a hip-dominant CMJ (hands on chest), one foot on each of two Kistler plates at 1000 Hz (BioWare export with moments and centre of pressure). The same jumps, filmed at 200 fps, are the lab demo in Kinematic Analysis and the CMJ demo in Joint Moment Analysis.
- **Demo: drop jump** is a real drop jump from two plates at 1000 Hz, with still standing after landing, so backward integration works.
- **Demo: squat jump** is computer-generated (one plate, 1000 Hz, body mass 72 kg). The push starts at 1.50 s from a still squat. Take-off velocity at the true take-off (1.80 s) is 2.29 m/s (26.7 cm), and the flight time is 0.475 s (27.7 cm by flight time, because it lands 2 cm lower than it took off). The tool gives about 1 cm more from take-off velocity (27.8 cm), because take-off is found where force drops below the contact threshold, slightly before the true take-off (the threshold from the empty plate, about 8 N here, gets closer than a fixed 20 N), when the body is still slightly faster. That makes a useful discussion point.
- **Demo: walking (two plates)** is the BioWare sample walking trial: two footsteps on two plates at 250 Hz, with Fx, Fy and Fz.
- **Demo: walking (four trials in one file)** is the BioWare sample with four right-foot trials merged into one file at 125 Hz, to practise splitting a file and comparing trials.

- **Demo: standing long jump** and **(single leg)** are real trials from two plates at 1000 Hz (both feet, one foot per plate; and left leg only).
- **Demo: 10/5 repeated hop test** and **reflexive eccentric squats** (bodyweight, 40% and 80% of body mass in dumbbells) are real trials from two plates at 1000 Hz.
- **Demo: IMTP** is a real isometric mid-thigh pull at 1000 Hz, with the body weight entered in BioWare.

Demos are chosen from **Try a demo** in the header. Personal details in the sample files were removed.

## Putting it online (GitHub Pages)

The simplest option is a folder in the existing GitHub Pages site, next to `video-analyser` (e.g. `force-analyser`):

1. Unzip the download.
2. In the repository, create the folder. Choose **Add file → Upload files**.
3. Drag in everything from the unzipped folder, keeping the subfolders (`css`, `js`, `icons`, `demo`).
4. Commit. It is live a minute or two later (e.g. `https://<username>.github.io/force-analyser/`).

To update it, upload the new files over the old ones. Bumping `VERSION` in `sw.js` also clears old offline copies.

It can be embedded in a VLE page with an iframe:

```html
<iframe src="https://<username>.github.io/force-analyser/" style="width:100%;height:1600px;border:0" allow="fullscreen"></iframe>
```

## Privacy

Files are read by the browser on the user's own device and are never uploaded. The session (files, labels, settings and events) is kept in the browser's own storage (IndexedDB) and can be saved as a project file. The tool makes no network requests apart from loading its own files.

## Methods in brief

- **Bodyweight:** the mean of the steadiest 1 s of still standing ending within the second before the start of movement in a CMJ or squat jump (Owen et al., 2014; Chavda et al., 2018), or the first still period after landing in a drop jump. It can also come from the body weight stored in the file, or a typed-in mass.
- **Contact:** by default the method of Lake et al. (2018): flight found with 10 N, its first and last 30 ms removed, and take-off/landing where force crosses that centre-flight mean + 5 SD (v2.3.0); or a fixed threshold, held for at least 10 ms. Take-off is the first sample below it and landing the first sample back above it. A short burst above the threshold in the air whose peak stays below 3 &times; the threshold (at least 50 N) is the plate ringing after take-off or a hard landing, not a contact, so it is ignored (v2.2.1).
- **Start of movement:** bodyweight ± 5 SD of the weighing period, moved back 30 ms (Owen et al., 2014), found by working back from the countermovement (CMJ) or push (squat jump) to the last sample inside the band, so sway earlier in the recording is ignored (v2.3.0). Alternatives (% of bodyweight, fixed N, first crossing) are in **Settings** with the evidence for each (Pérez-Castilla et al., 2019; Barefoot et al., 2022).
- **Jump type:** taken from the file name when it says (CMJ, cm, SJ, SQJ, drop jump), otherwise a CMJ is a trial whose centre of mass moves down faster than 0.4 m/s before the push (v2.3.0).
- **Squat jump countermovement check:** any dip below bodyweight bigger than the start-of-movement band in the second before the push is flagged.
- **Integration:** a = (F − W) / m, then velocity and displacement by the trapezoid rule (or rectangles), as in Robertson et al. (2014, ch. 4). CMJ and squat jump start from rest at the start of movement. Drop jump: touchdown velocity from backward integration (from the still standing after landing, where velocity is zero) or from the box height (forward integration, v = −√(2gh)).
- **Phases:** McMahon et al. (2018). Unweighting ends at peak downward velocity (force back to bodyweight); braking ends at zero velocity; propulsion ends at take-off.
- **Jump height:** v² / 2g from take-off velocity, and g t² / 8 from flight time (Linthorne, 2001; Moir, 2008).
- **Filtering:** 2nd-order Butterworth run forwards and backwards (4th order, zero lag), cut-off corrected for the two passes (Winter, 2009), with longer end padding than the video tool because force data are sampled faster.

The full explanation, written for students, is in the tool under **How everything is calculated**.

## Citation

Bright, T. E. (2026). *Force Analysis* (Version 2.7) [Computer software]. Plymouth Marjon University. https://tommyebright.github.io/force-analyser/

The **Cite** button in the tool copies this in APA, Harvard or BibTeX.

## References

- Barefoot, M., Lamont, H. and Smith, J.C. (2022) Comparison of the reliability of four different movement thresholds when evaluating vertical jump performance. *Sports*, 10(12), 193.
- Chavda, S., Bromley, T., Jarvis, P., Williams, S., Bishop, C., Turner, A.N., Lake, J.P. and Mundy, P.D. (2018) Force-time characteristics of the countermovement jump: analyzing the curve in Excel. *Strength and Conditioning Journal*, 40(2), 67–77.

- Ebben, W.P. and Petushek, E.J. (2010) Using the reactive strength index modified to evaluate plyometric performance. *Journal of Strength and Conditioning Research*, 24(8), 1983–1987.
- Flanagan, E.P. and Comyns, T.M. (2008) The use of contact time and the reactive strength index to optimize fast stretch-shortening cycle training. *Strength and Conditioning Journal*, 30(5), 32–38.
- Linthorne, N.P. (2001) Analysis of standing vertical jumps using a force platform. *American Journal of Physics*, 69(11), 1198–1204.
- McMahon, J.J., Suchomel, T.J., Lake, J.P. and Comfort, P. (2018) Understanding the key phases of the countermovement jump force-time curve. *Strength and Conditioning Journal*, 40(4), 96–106.
- Moir, G.L. (2008) Three different methods of calculating vertical jump height from force platform data in men and women. *Measurement in Physical Education and Exercise Science*, 12(4), 207–218.
- Owen, N.J., Watkins, J., Kilduff, L.P., Bevan, H.R. and Bennett, M.A. (2014) Development of a criterion method to determine peak mechanical power output in a countermovement jump. *Journal of Strength and Conditioning Research*, 28(6), 1552–1558.
- Pérez-Castilla, A., Rojas, F.J. and García-Ramos, A. (2019) Reliability and magnitude of loaded countermovement jump performance variables: a technical examination of the jump threshold initiation. *Sports Biomechanics*, 21(5).
- Robertson, D.G.E., Caldwell, G.E., Hamill, J., Kamen, G. and Whittlesey, S.N. (2014) *Research Methods in Biomechanics*, 2nd edn. Human Kinetics.
- Street, G., McMillan, S., Board, W., Rasmussen, M. and Heneghan, J.M. (2001) Sources of error in determining countermovement jump height with the impulse method. *Journal of Applied Biomechanics*, 17(1), 43–54.
- Winter, D.A. (2009) *Biomechanics and Motor Control of Human Movement*, 4th edn. Wiley.

## Files

```
index.html             the page
css/style.css          styles (shared look with Kinematic Analysis)
js/app.js              start-up and wiring
js/state.js            shared state, saving, helpers
js/parse.js            reading BioWare and other text/CSV files
js/analyse.js          bodyweight, events, integration, phases (no page code, so it can be tested on its own)
js/vars.js             every result: name, level, units and how it is worked out
js/maths.js            filter, residual analysis, integration, statistics
js/plot.js             canvas charts
js/trace.js            the main force-time graph, overview strip, read-out and play
js/figure.js           the jumper
js/integ.js            the force-to-displacement tab
js/filterview.js       the filter tab
js/results.js          key numbers, results table, quality checks
js/events.js           the events tab
js/setup.js            the setup tab (jump type, bodyweight, plates and columns)
js/session.js          sessions: adding files, labels
js/reactive.js          the 10/5 hop test and the reflexive eccentric squat
js/generic.js           analysis of any force–time data from points marked by hand (walking, running, landing, isometric, any)
js/gtrace.js            the graph for those trials (points, windows, cursor, zoom)
js/gpanel.js            the Points tab, windows and their exports
js/compare.js          comparing trials and whole-session exports
js/export.js           CSV, PNG, Word report, project files
js/zip.js              a tiny zip writer for the Word report
sw.js                  offline support
manifest.webmanifest   app install details
demo/                  demo trials
icons/                 app icons
```

Built by Dr Tommy Bright.
