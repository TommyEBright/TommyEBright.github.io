# Signal to Activation

Three parts, linked by the buttons in the header:

1. `nervous-system.html` (`js/nervous.js`): The Nervous System. Sport-focused introduction adapted from the SESC53 nervous system lectures: why it matters, CNS and PNS, brain and spinal cord, the neuron, the action potential, conduction speed, the synapse, spindles and GTOs, reflexes, the autonomic system, neural adaptations to training, and an ordering game. Embeds two Dr Matt and Dr Mike videos (action potential, synaptic transmission) with jump-to buttons. Reorder steps by editing the `ST` list near the end of `js/nervous.js`.
2. `origin.html` (`js/origin.js`): Where the Signal Comes From. Brain to muscle (upper and lower motor neurons), the neuromuscular junction, the action potential, what the sensor hears, then section 5, From electrical signal to contraction, split into sub-steps 5a to 5f: the structural levels down to the myofilaments, the sarcomere with its bands and discs (with a prediction task), excitation&ndash;contraction coupling, the cross-bridge cycle, titin, the length&ndash;tension relationship (with the Dr Matt and Dr Mike sliding filament video and chapter jumps in 5a to 5d), then recruitment with fibre types, and two ordering games. Reorder steps by editing the `SECTIONS` list near the end of `js/origin.js`; a section with `steps` is shown as a group and numbered 5a, 5b and so on.
3. `index.html` (`js/app.js`): Signal to Activation, described below.

A step-by-step explanation of how raw surface EMG becomes a linear envelope, %MVIC and onsets, for first-year students (and as a recap in Years 2 and 3). Companion to EMG Analysis (`../emg-analyser/`), in the same way Force to Motion partners Force Analysis and Position to Motion partners Kinematic Analysis.

Runs in the browser, works offline once loaded, nothing is uploaded.

## The steps
1. Raw EMG (with a 0.3 s zoom that follows the cursor)
2. Band-pass filter, 20–450 Hz
3. Full-wave rectify
4. Linear envelope (cut-off slider, 6 Hz to start)
5. Normalise to an MVIC
6. Onset and offset (threshold = rest mean + k SD, slider for k)
7. Reading EMG (what it can and cannot tell you)

Each step has one plain sentence, the equation, the numbers at the cursor, a quick check and two levels of help. `index.html#4` opens step 4.

## Method
The same as EMG Analysis, using its own `dsp.js` (copied here): 4th order Butterworth band-pass 20–450 Hz and 4th order low-pass 6 Hz, both run forwards and backwards (zero lag). %MVIC uses the highest 6 Hz envelope across the muscle's MVIC trials. Onsets use a 50 Hz envelope, rest mean + k SD (k = 3 to start) held for at least 30 ms (Hodges and Bui, 1996), the same as the onset guide in EMG Analysis.

## Data
`data/nhe.json`: right semitendinosus, Delsys Trigno at 1926 Hz, the first 11.5 s of the EMG Analysis Nordic hamstring demo (two reps), in µV. `mvic` holds the 6 Hz envelope of the highest knee flexion MVIC (downsampled to about 100 Hz) and its peak. `rest` is the quiet period used for the onset threshold.
