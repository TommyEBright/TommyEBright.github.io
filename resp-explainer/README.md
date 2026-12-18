# The Respiratory System

An interactive learning resource on breathing, gas exchange and oxygen transport in sport and exercise, and on measuring lung function and aerobic fitness. It is built on the same engine and design as the cardiovascular resource (`../cardio-explainer/`), the endocrine resource (`../endocrine-explainer/`) and the nervous system resource (`../emg-explainer/nervous-system.html`).

Live at https://tommyebright.github.io/resp-explainer/

The matching lecture slides are a separate deck at https://tommyebright.github.io/resp-deck/ (folder `resp-deck/`), so the two can be hosted and updated separately. The numbers in the steps match the slides.

## Steps

| # | Step | What students do |
|---|------|------------------|
| 1 | Why breathing matters | Follow oxygen through the four processes |
| 2 | The airway map | Take the tour, explore, then find each part |
| 3 | Two zones and dead space | Sort the airways, change breath size, add a snorkel |
| 4 | Alveoli and the respiratory membrane | Fick's law with healthy, exercise, emphysema, fibrosis and altitude |
| 5 | Breathing in and out | Boyle's law in quiet and forced breathing, and sort the muscles |
| 6 | Lung volumes and capacities | Clickable spirogram at rest and in exercise |
| 7 | How much air do you move? | Minute and alveolar ventilation |
| 8 | What tells you to breathe? | Six situations and the receptors that drive them |
| 9 | Partial pressure | Dalton's and Henry's laws from sea level to Everest |
| 10 | Down the gradient | Partial pressures round the loop at rest and in hard exercise |
| 11 | Carrying oxygen | The dissociation curve and the Bohr effect |
| 12 | Measuring lung function | Peak flow zones, forced blow patterns, rejecting faulty blows, interpreting three participants and an exercise challenge test |
| 13 | Measuring aerobic fitness | RER, the V̇O₂max criteria for two participants and breathing reserve |
| 14 | Put it in order | Three ordering chains and the reference list |

Oxygen molecules are red dots and carbon dioxide molecules are blue dots. Blood keeps the cardiovascular colours: blue is oxygen-poor and red is oxygen-rich.

## Files

- `index.html` is the page shell.
- `js/resp.js` holds all 14 steps and the engine. Press P for presenter view and use the arrow keys to change step. `#n` in the address opens step n.
- `css/style.css` is shared unchanged with the other resources.
- `sw.js` keeps the page working offline. Bump `VERSION` (and the `?v=` numbers in `index.html`) whenever you change a file. It only deletes its own `resp-` caches.
- `manifest.webmanifest` and `icons/` let it be installed as an app.

Videos are by Dr Matt and Dr Mike on YouTube, embedded with youtube-nocookie.com.
