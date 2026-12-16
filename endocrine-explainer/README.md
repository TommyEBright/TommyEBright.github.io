# The Endocrine System

An interactive teaching resource on hormones in sport and exercise (SESC53), in 13 steps. It uses the same engine and design as
`emg-explainer/nervous-system.html`.

| Step | Topic | What students do |
| --- | --- | --- |
| 1 | Why hormones matter in sport | Pick a moment in sport and follow the hormone |
| 2 | Nerves or hormones | Compare speed, reach and duration |
| 3 | The gland map | Tour, explore, then find the gland (14 questions) |
| 4 | Three types of hormone | Card sort, then follow each type through the blood |
| 5 | Lock and key | Peptide and steroid routes, one stage at a time |
| 6 | Feedback loops | Push glucose, cut the feedback, compare positive feedback |
| 7 | The control centre | Follow five hypothalamus and pituitary chains |
| 8 | Thyroid and calcium | Calcium control and metabolic rate |
| 9 | Adrenals and stress | Layers of the gland, stress over time, cortisol and intensity |
| 10 | Pancreas and blood glucose | Simulation with meals, running, type 1 and type 2 diabetes |
| 11 | A three hour ride | Predict six hormones, then scrub through the ride |
| 12 | Hormones and training | GH to IGF-1, one session, and what 15 weeks of training showed |
| 13 | Put it in order | Two ordering games, plus the reference list |

## Files

- `index.html` is the page and `css/style.css` the styles (copied from `emg-explainer`, with additions at the end).
- `js/endocrine.js` holds every step. Reorder the `ST` list near the bottom to change the order.
- `sw.js` keeps the page working offline. Change `VERSION` in it, and the `?v=` numbers in `index.html`, whenever a file changes.

## Homeostasis HQ (the game)

`game.html`, `css/game.css` and `js/game.js`. Students release hormones to keep an athlete in balance through three races.
Change the speed, events and dials in `RACES` and `EVENTS`, the hormones in `HORM`, and the size of each dose in `DOSE`, all near the top
of `js/game.js`. One race earns up to three stars (finish, 75% of the time in the green, few wasted doses and no stops). Scores are kept
only while the page is open. The numbers are tuned for play, not physiology.

Keys: `1` to `6` pick a gland, `Q` `W` `E` and `A` `S` `D` release its first and second hormone, `H` gives a hint, `P` pauses.

## Teaching

Press `P` for presenter view and the left and right arrow keys to change step. Lecturer notes are at the bottom of step 1.
The simulations and curves show patterns, not exact values. Figures from studies are cited beside them and listed in step 13.
