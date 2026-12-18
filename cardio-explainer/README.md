# The Cardiovascular System

An interactive learning resource on the heart, blood vessels and blood in sport and exercise. It is built on the same engine and design as the endocrine resource (`../endocrine-explainer/`) and the nervous system resource (`../emg-explainer/nervous-system.html`).

Live at https://tommyebright.github.io/cardio-explainer/

The matching lecture slides are a separate deck at https://tommyebright.github.io/cv-testing-deck/ (folder `cv-testing-deck/`), so the two can be hosted and updated separately.

## Steps

| # | Step | What students do |
|---|------|------------------|
| 1 | Why the cardiovascular system matters | Follow oxygen from the lungs to working muscle |
| 2 | The heart map | Take the tour, explore, then find each part |
| 3 | The route blood takes | Follow one red cell round both circuits |
| 4 | Blood vessels | Compare the five vessels and change an arteriole's width |
| 5 | Getting blood back to the heart | Muscle pump, respiratory pump and broken valves |
| 6 | The heart's electrics | Follow one beat through the conduction system and read ECG strips |
| 7 | The cardiac cycle | Five phases, valves, heart sounds, pressure and volume |
| 8 | Controlling heart rate | Vagal brake, sympathetic accelerator and the pacemaker potential |
| 9 | Stroke volume and cardiac output | Frank–Starling curve and Q = SV × HR |
| 10 | Blood pressure and the baroreflex | Stand up with a normal or weak reflex |
| 11 | From rest to maximum | Predict each response, then the Fick equation |
| 12 | Training the heart | Untrained, after 12 weeks and elite profiles |
| 13 | Put it in order | Three ordering chains and the reference list |

Blue always means oxygen-poor blood and red always means oxygen-rich blood.

## Files

- `index.html` is the page shell.
- `js/cardio.js` holds all 13 steps and the engine. Press P for presenter view and use the arrow keys to change step. `#n` in the address opens step n.
- `css/style.css` is shared unchanged with the endocrine resource.
- `sw.js` keeps the page working offline. Bump `VERSION` (and the `?v=` numbers in `index.html`) whenever you change a file. It only deletes its own `cardio-` caches.
- `manifest.webmanifest` and `icons/` let it be installed as an app.
