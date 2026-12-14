# Kinematic Analysis

Linear and angular kinematics from your own video files. A free 2D video analysis tool for sport and exercise biomechanics.

It runs entirely in the web browser. Videos are opened from the user's own device and are never uploaded. It can be installed as an app on laptops, tablets and phones, and works offline once loaded.

## What it does

It works for any movement filmed side-on (e.g. a squat, throw, kick, lift, gait, cycling, running or jumping), with extra results for running, vertical jumps and repeating movements.

- **Session:** add one video or several (file names such as `Cody_HighTee_1.avi` or `P01-Pre-2.mp4` fill in participant, condition and trial) (e.g. one participant's trials, or one trial from each participant) and label each with participant, condition and trial number. Work through them one at a time with **Next trial**. Markers, angles and settings carry over, and calibration can carry over after the user confirms the camera has not moved.
- **Setup:**
  - frame-rate detection, and a "slowed down by" setting for slow-motion clips saved at 30 fps;
  - which way the participant faces (left, right, or no fixed direction);
  - rotate and mirror the picture.
- **Calibrate:** scale from a known length, custom origin, camera tilt correction, a calibrated grid to check the scale, and an option to hide the calibration line once it is done.
- **Markers:**
  - starts blank; users name their own markers, optional segments between them, and their own angles;
  - joint (relative) angles: 0–180° (180° = straight), flexion (0° = straight), or 0–360° anticlockwise, which can show hyperextension;
  - segment (absolute) angles from horizontal (anticlockwise +, −180° to 180° or 0° to 360°) or from vertical;
  - each marker is a body marker or an **object** (e.g. a ball, bat or implement); clicks on an object stay exactly where you click;
  - marker sets can be saved as a file and loaded again.
- **Digitise:**
  - **Manual** (click every frame) or **Automatic** (click once, the tool tracks). In manual mode you can click every marker on each frame or just one (e.g. only the ball, to get its velocity), and the tool moves on by a set number of frames after each click;
  - clicks auto-centre on the nearest marker (reflective, coloured or dark), like Quintic; it can be turned off;
  - automatic marker tracking. Reflective markers (bright on a darker background, as in most labs) are tracked as blobs: each marker gets the bright blob that best fits its own predicted path, size and segment lengths, a blob can belong to only one marker, and the other markers nearby are followed too (even ones not in the marker set), so a tracked marker cannot jump onto a neighbour. This works with full 3D marker sets filmed in 2D, where only a few markers are wanted;
  - when a marker cannot be seen (hidden, merged with a reflection), it is left as a gap rather than guessed, and picked up again only when a blob appears where it should be and its segments are about the right length. Short gaps are filled smoothly. Settings can switch this to pausing and asking for a click instead;
  - tape, coloured or dark stickers are tracked by template matching, which pauses and asks for a click when a marker is lost or a position looks wrong. Uncertain frames are listed for checking.
- **Settings and Cite (top bar):** tracking settings, and every variable the tool gives (position, displacement, velocity, acceleration, joint and segment angles, angular velocity and acceleration, contact, flight and step times, step length, jump height and the processing steps) with a biomechanical definition and a worked example. **Cite** gives APA 7th, Harvard and BibTeX references.
- **Events:** the movement (any movement, vertical jump, running, or repeating) is chosen here or in Results, and sets the event buttons and suggestions. Named event buttons (including your own), nudging a frame at a time, suggested events (running contacts, jump take-off and landing, or the highest and lowest point of a marker in each cycle), a stopwatch for the time between any two events, and looping a phase.
- **Video formats:** MP4 and MOV open directly. MJPEG AVI files (most lab high-speed cameras and Quintic) are read directly, frame by frame, with the frame rate taken from the file, so there is no converting. Other files the browser cannot play (e.g. other AVI types, or iPhone HEVC on Windows) can be converted to MP4 inside the tool with **Convert to MP4**.
- **Measure:** distance, joint angle, segment vs vertical or horizontal, and the angle between two lines on a single frame. **Reference lines** (horizontal, vertical, or in any direction) stay on the video on every frame and can be dragged; they follow the calibration (and tilt correction), and the line in any direction shows its length and angle from horizontal.
- **Force (sync with force platform data):** load a force file (BioWare export or any text/CSV file with time and force columns), then open the sync view: the video and a zoomable force–time graph side by side (full screen if wanted), each stepped a frame or a sample at a time. Pick one moment seen in both (e.g. take-off), press **Sync**, then check a second moment (e.g. landing, the next foot contact); the tool reports how far apart the video and force are there, in ms and frames. Once synced, vertical force appears in Results (graph and live data) and in every export, plus a full-rate synced force CSV.
- **Results (per trial):**
  - **Results for** a chosen movement (any movement for generic results, vertical jump, running, or repeating), changed at any time;
  - key numbers for the activity (e.g. peak resultant velocity, ranges and distance travelled; cycle time and cadence; contact and step times; flight time and jump height), an angular kinematics table and values at each event;
  - graphs of linear position, velocity and acceleration (x, y or resultant), the trajectory (path) of each marker, and angular position, velocity and acceleration, with max and min marked and time measured from an event if wanted;
  - a filter check with residual analysis, quality checks, and a live data panel under the video.
- **Figure (publication quality):** builds figures for reports, posters, papers and slides from the filtered results: variables over time (one graph with left and right axes, or stacked panels A, B, C sharing a time axis, with event lines and shaded phases such as stance), time-normalised curves (each cycle, mean ± SD, from this trial or every trial in the session grouped by participant or condition, with lines where the other events fall on average), angle–angle and phase-plane plots (over real time or the mean cycle, with direction arrows and events), and stick-figure sequences (every few frames or at each event, overlaid or spread out, with a scale bar). Every colour, line style, axis limit, label, font and size can be changed, with journal, slide and poster presets and colour-blind-safe colours. Saves as a PNG at three times the size (about 300 dpi) or an editable SVG.
- **Time normalisation:** any phase between two events (e.g. touchdown to toe-off, or one pedal cycle from an event to the next of the same name) is resampled to 0–100% (101 points by default), with the ensemble average (mean ± SD).
- **Compare trials (whole session):** a table of chosen measures for every trial with group mean ± SD; every trial on one graph over real time (any variable, including synced force), lined up on an event, with trials shown or hidden and an optional group mean ± SD; and overlaid time-normalised curves by group.
- **Exports:**
  - **Continuous, Discrete and Time-normalised:** every linear and angular variable, frame by frame; maximum, minimum, time of each, range, mean and values at events; or 0–100% of a phase with the ensemble average.
  - **Quick downloads:** everything over time, summary, time-normalised, marker coordinates (raw pixels, metres and filtered, clicked or tracked), frame and graph images, and a photo sequence.
  - **Whole session:** your chosen discrete values, key numbers and time-normalised data for every trial, with participant, condition and trial columns.
  - **Project file:** saves the whole session (not the videos).

Variable names follow Robertson et al. (2014) *Research Methods in Biomechanics*: linear and angular kinematics, segment (absolute) and joint (relative) angles, central differences, residual analysis, time normalisation and ensemble averages.

## Demo clips

- **Demo: CMJ** is a computer-generated countermovement jump with hands on hips, at 120 fps, with a 1 m pole for calibration and five markers (shoulder, hip, knee, ankle, toe), built from a real force platform recording of a CMJ. Take-off is frame 176 and landing frame 221 (flight 0.375 s, jump height about 17.2 cm by flight time). The hip drops 25.9 cm in the countermovement, and the knee is flexed about 86° at the lowest point (frame 139), so students can check their answers.
- **Demo CMJ force data** (Force tab) is the force platform recording of the same jump (BioWare export, 250 Hz), for practising the sync.
- **Demo: sprint** is a real sprint filmed at 240 fps but saved as a 30 fps file (slowed 8×). It shows why the slow-down setting matters. There are no markers or calibration object, so it is for event timing and clicking joints by hand.

## Putting it online (GitHub Pages)

The simplest option is a folder in an existing GitHub Pages site (e.g. `video-analyser`):

1. Unzip the download.
2. In the repository, open the folder (or create it). Choose **Add file → Upload files**.
3. Drag in everything from the unzipped folder, keeping the subfolders (`css`, `js`, `icons`, `demo`).
4. Commit. It is live a minute or two later (e.g. `https://<username>.github.io/video-analyser/`).

To update it, upload the new files over the old ones the same way. The app checks for new files whenever it is online. Bumping `VERSION` in `sw.js` also clears old offline copies.

To install it as an app, open the address in Chrome or Edge and use **Install**. On an iPhone or iPad, use Safari's **Share → Add to Home Screen**.

It can be embedded in a VLE page with an iframe:

```html
<iframe src="https://<username>.github.io/video-analyser/" style="width:100%;height:1400px;border:0" allow="fullscreen"></iframe>
```

## Privacy

Videos are read by the browser on the user's own device and are never uploaded. The session (markers, events, labels and settings, but not the videos) is kept in the browser's local storage and can be saved as a project file. The tool makes no network requests apart from loading its own files. The one exception is the first time someone presses **Convert to MP4**, when it downloads the converter (ffmpeg.wasm core, about 31 MB) from jsDelivr. The conversion itself runs on the user's computer and the video is not uploaded.

## Methods in brief

- **Filtering:** a 4th-order zero-lag Butterworth low-pass filter (2nd order, run forwards and backwards). The cut-off is corrected for the two passes (Winter, 2009), and the ends are padded with an odd reflection. Residual analysis suggests a cut-off.
- **Derivatives:** first and second central (finite) differences (Robertson et al., 2014, eq. 1.6, 1.8, 1.17 and 1.19).
- **Gap filling:** natural cubic spline.
- **Angles:**
  - joint (relative) angles from the dot product of segment vectors (180° = straight, or flexion with 0° = straight), or 0–360° anticlockwise as the difference of the two segment angles;
  - segment (absolute) angles from horizontal (anticlockwise +) or vertical, in a frame where forwards and up are positive;
  - angles that can cross 0/360° or ±180° are made continuous (no change of more than 180° between frames), so rotations such as a crank are handled.
- **Auto-centre:** the contrast-weighted centre of the compact, roundish blob nearest the click (or the tracked position).
- **Time normalisation:** a natural cubic spline through the filtered data within each phase, read at n evenly spaced times; mean and SD are taken point by point.
- **Marker tracking:** colour zero-mean normalised cross-correlation with sub-pixel refinement, constant-velocity prediction and two templates. It pauses for a click when the match drops below the strictness level, or when a marker jumps away from its predicted path, a segment length changes suddenly, or two markers merge.

The full explanation, written for students, is in the tool under **How everything is calculated**.

## References

- Bartlett, R. (2007) *Introduction to Sports Biomechanics*, 2nd edn. Routledge.
- Hamill, J., Knutzen, K.M. and Derrick, T.R. (2015) *Biomechanical Basis of Human Movement*, 4th edn. Wolters Kluwer.
- Payton, C.J. and Bartlett, R.M. (eds) (2008) *Biomechanical Evaluation of Movement in Sport and Exercise*. Routledge.
- Robertson, D.G.E., Caldwell, G.E., Hamill, J., Kamen, G. and Whittlesey, S.N. (2014) *Research Methods in Biomechanics*, 2nd edn. Human Kinetics.
- Winter, D.A. (2009) *Biomechanics and Motor Control of Human Movement*, 4th edn. Wiley.

## Files

```
index.html             the page
css/style.css          styles
js/app.js              start-up and wiring (setup, calibration, markers, angle builder, demos, install)
js/state.js            shared state, saving, helpers
js/session.js          sessions: adding videos, labels, next trial, carrying settings over
js/maths.js            calibration, filter, residual analysis, derivatives, angles, gap filling
js/video.js            video loading, frame rendering, rotate/flip, seeking, frame-rate detection
js/avi.js              reading MJPEG AVI files frame by frame
js/overlay.js          drawing, magnifier, clicking, auto-centre, measurements
js/tracking.js         marker tracking, jump checks, the pause-and-click flow, quality flags
js/events.js           events, stopwatch, loop, suggested events, event-based values
js/results.js          results, graphs, time normalisation view, filter check, quality checks, live data
js/normalise.js        time normalisation maths
js/compare.js          comparing trials and whole-session exports
js/force.js            force data: loading, the sync view, syncing and the check
js/forceparse.js       reading force platform text files (same reader as Force Analysis)
js/vars.js             the kinematic variables and their names (Robertson et al., 2014)
js/builder.js          the export builder (choose continuous and discrete variables)
js/charts.js           SVG charts
js/convert.js          converting unplayable videos (e.g. AVI) to MP4 with ffmpeg.wasm
js/ffmpeg/             ffmpeg.wasm loader (MIT licence); the converter core is downloaded only when needed
js/export.js           per-trial CSV exports, images, photo sequence, project files
sw.js                  offline support
manifest.webmanifest   app install details
demo/                  demo clips (MP4 and WebM) and the demo CMJ force file
icons/                 app icons
```

Built by Dr Tommy Bright.

## Lab CMJ demo (v2.6.1)
A real countermovement jump from our lab, 200 fps (face blurred), one foot on each of two Kistler plates. It loads ready digitised (six markers tracked from the video), calibrated in the plane of the leg (327.5 px per m: the plate edge is about 15 cm nearer the camera, so it is not the scale), with the origin at the middle of the plate on its surface and the force lined up at landing (video time = force time + 0.0151 s, found by matching the centre of mass from the markers to the one from the force). Export → Open in Joint Moment Analysis sends it straight across.

## Drop landing demo, from the front (v2.6.6)
A real single-leg drop landing (left leg) from our lab, filmed from the front at 200 fps (brightened), landing on Kistler plate FP2. It loads ready digitised: nine points tracked from the video (ASIS, thigh, lateral and medial epicondyles and malleoli, foot), plus the knee and ankle joint centres as the midpoints of the lateral and medial markers. Calibrated on the plate's 0.40 m front edge, entered as 0.43 m because the edge is about 30 cm nearer the camera than the leg (camera about 4 m away), with the origin at the middle of the plate on its surface. The video and force had separate clocks and are lined up at foot contact (frame 570 = the first force sample above 10 N). Export → Open in Joint Moment Analysis, then choose the frontal plane, left leg, camera in front, plate FP2, a 10 N threshold and centre of pressure direction Flipped.

Fix: with "No fixed direction", x is now + to the right of the picture, as the Setup help says (it was mirrored before).

## Playhead on the graphs (v2.6.2)

While the video plays (or as you step through frames), a red line moves across every time-based graph in Results, and a dot moves along each marker's trajectory. Pause at any moment to see exactly where it sits in the data. Clicking a graph still jumps the video to that moment.
