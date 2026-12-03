# EMG Analysis

The third tool in the suite, after Kinematic Analysis and Force Analysis. It runs in the browser on surface EMG from Delsys EMGworks text exports, or from any text or CSV file with EMG columns. Nothing is uploaded. It works offline once loaded and can be installed as an app.

## What students do
One row of six steps stays at the top of the page, with **Back** and **Next** and a one-line note on what to do (with a **Why?**).

1. **Files and set-up.** Add every file from the session at once (or try a demo). Participant, exercise and side are read from the file names (e.g. `P01_Nordic_L.csv`, `Kieron_hammy_MVC_R_BF.csv`) and MVIC files are matched to their muscle and side; anything wrong can be changed in the file list. A four-box checklist (what you are analysing, what sets 100%, exercises named, reps found) ticks itself off. Normalisation and the muscles' MVIC values sit under the graph.
2. **Reps.** Press **Find reps**, then check each shaded box covers one rep. Every point can be dragged, deleted or marked by hand.
3. **Results** for the open file: peak and mean, on/off, average waveform, then more; a methods paragraph; quality checks.
4. **Compare** every file side by side, with one click: **Left vs right**, **Muscle vs muscle**, **Exercise vs exercise** (and participants, if there are several). Bars show mean ± SD with every rep as a dot. Left vs right adds an asymmetry table: (higher − lower) ÷ higher × 100 and which side is higher (Bishop et al., 2018), next to the rep-to-rep CV, so students can see whether the difference is bigger than the noise. Muscle vs muscle adds a ratio table (e.g. BF:ST). Average waveforms follow the same choice. The per-file table and timing/co-contraction are under **Every file**.
5. **Figure** builder (PNG or SVG).
6. **Export**: discrete and continuous data, images, project file.

**Go deeper** (from the step bar): processing steps, median frequency, on/off settings and rate of rise. Help for before collecting, the glossary and every calculation are at the bottom of the page.

## Muscles and sides (v1.6.0)
Side (L/R) is read from the muscle name (or the file name, for one sensor moved between legs). Each muscle keeps one colour family: darker for the right, lighter for the left. Side is a column in every session CSV.

## Movement sensors (v1.6.1)
Under the file list, each sensor can be set to **Muscle** or **Movement only**. A movement sensor (e.g. a spare Trigno taped to the trunk for RDLs) has no EMG results and needs no MVIC; its accelerometer becomes the default signal for finding reps.

## Demo: hamstrings, left vs right
One participant (P01) from a Marjon practical: sensors on both biceps femoris and semitendinosus; MVICs prone, knee at ~30° flexion, a 5 s maximal isometric pull into a fixed object (foot turned out for BF, neutral for ST); then a Nordic and an RDL on each leg. Reps are marked: a Nordic rep is the lowering (start to the catch), an RDL rep is the whole rep, split at the bottom. The files are the raw EMG in µV (1 dp), checked against SciPy: e.g. Nordic right BF 54.9% MVIC mean, 91.6% peak.

## Help for first-time EMG users (v1.5.0)
- **How EMG works (1 min):** a four-card walkthrough that opens the first time (and from the header). It covers what the sensor records, what 100% means, one rep or stride at a time, and the words students will see.
- **What 100% means:** one line at the top of Results (e.g. "100% = the average activity across the strides in Preferred"). It also checks that the reference trial itself reads 100%.
- **Reference trial default:** 100% is now the **mean** of the reference trial's strides, so the reference reads 100% and 120% means 20% more. The peak is still an option in Step 1.
- **Checks that say what to do**, in Step 2 and Results:
  - a missing foot strike, with a button that adds it
  - too few reps or strides
  - a cadence that missed its label (e.g. "labelled 90%, reached 92%")
- **What do these results say?** A plain-English summary, closed until opened ("try to answer yourself first"), with a fixed caution about one participant.
- **Inline warnings** where a mistake would happen:
  - iEMG across cadences or rep lengths
  - ratios without %MVIC
  - comparing one muscle with another in Compare

## Processing (matches the lab MATLAB script)
- Band-pass 20–450 Hz, 4th-order Butterworth, zero lag (`butter(4,[20 450]/nyq,'bandpass')` + `filtfilt`)
- Full-wave rectify
- Low-pass 6 Hz, 4th order, zero lag
- Clip values below zero
- %MVIC = envelope ÷ the highest MVIC envelope for that muscle (per participant) × 100

The JavaScript filters match SciPy to about 1e-13. Whole-trial values reproduce `hamstring_EMG_amplitude_results.xlsx` to every decimal place shown (e.g. RDL SM 158.87% peak and 33.98% mean; NHE SM 191.09% and 62.13%).

## Finding reps (js/events.js)
Three choices: which signal, what to look for, and the limits. Each activity has a preset.
- **Running or walking:** impacts (accelerometer high-passed at 15 Hz), one foot strike per stride, stride time from the autocorrelation.
- **Gym exercise:** tilt angle (accelerometer low-passed at 1.5 Hz = gravity; angle from the starting position); a rep is out and back, with the phase change at the furthest point.
- **Cycling:** the most-moving axis, one peak per cycle.
- **Jumping:** flight is where the acceleration is near 0 g. **Not yet checked against real jump data.**
- **Isometric holds:** EMG above a level.
- **Something else:** any signal in the file (including extra channels such as a dynamometer angle) with any of the four methods.

Checked on four treadmill running trials (BF and VL) and the two demo files. The cycling, jump and isometric presets have only been checked on made-up signals, so test them on real trials before students rely on them.

## Demo
A hamstring session (one participant): 7 MVIC files, a Romanian deadlift and a Nordic hamstring exercise. In "reps already marked", the RDL has 6 reps. The NHE has 4 reps, catch phases, a rest period, and onsets and offsets for reps 1 and 2. **These are real participant data: confirm consent covers public use before publishing.**

## Hosting
Upload the folder to GitHub Pages, as for the other tools. When you change any file, bump `VERSION` in `sw.js` and the `?v=` numbers.
