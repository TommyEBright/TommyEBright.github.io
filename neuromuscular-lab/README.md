# Neuromuscular Function Lab

A mobile-first teaching app for a neuromuscular testing practical. Students record their trials for six tests and get live calculations. Each test is linked back to Part 1, The Nervous System.

The six tests are:

- countermovement jump
- squat jump
- drop jump
- standing long jump (horizontal distance in cm)
- NordBord
- isometric hamstring bridge

The app is a single self-contained file, `index.html`, with inline CSS and vanilla JavaScript. It has no frameworks, no build step, no server and no external requests, so it works offline and inside a Canvas iframe.

## Sections

- **Learn** has one card per test. Each card covers what the test measures, which parts of the nervous system it relies on, a drawn diagram and a "think about it" question. The cards link to the matching steps of Part 1.
- **Collect** holds the participant details (code, sex, body mass and date) and one screen per test. Each test takes 2 to 5 trials, with 3 as the default. The calculations update live as the student types.
- **Results** shows a summary table, the derived metrics, a dot plot for each variable (every trial, with the mean marked) and a reflection box.
- **Example data.** A "Show example data" button, on Results and on the EUR card in Learn, loads a made-up participant (EX01) so every screen can be seen filled in. The example is never saved and does not touch the student's own data. "Back to my data" returns to the student's entries.
- **Quiz** has 20 shuffled multiple-choice questions with explanations, a score at the end and a retry.
- **Export** offers:
  - a long-format CSV, with one row per trial
  - a summary CSV
  - copy as tab-separated text, for pasting into a shared spreadsheet
  - clear all data, with a confirmation step

## Calculations

| Metric | Formula |
|---|---|
| Mean | sum ÷ n |
| SD | sample SD, √(Σ(x − mean)² ÷ (n − 1)). Shown as n/a with only one trial |
| CV% | SD ÷ mean × 100, to 1 dp |
| EUR | mean CMJ height ÷ mean SJ height. Shown in three bands (below 1.00, 1.00 to 1.09, 1.10 and above) from practitioner guidance (Clubb, 2025; VALD Performance, 2026), and against published group values from McGuigan et al. (2006) and VALD's American football data |
| RSI (drop jump) | jump height (m) ÷ contact time (s), for each trial |
| RSImod (CMJ) | jump height (m) ÷ time to take-off (s). Used when RSImod is left blank |
| Asymmetry % | (stronger − weaker) ÷ stronger × 100, using each leg's mean, with the stronger side named |
| Relative force | peak force (N) ÷ body mass (kg) |

Unusual values, such as a jump over 80 cm or a contact under 100 ms, get a "check this value" prompt. The app still records them.

## Checking the calculations

Open `index.html?test` to run the built-in checks. The live version is at https://tommyebright.github.io/neuromuscular-lab/?test.

The checks cover:

- mean, SD (n − 1), CV%, EUR, RSI, RSImod, asymmetry and relative force
- the edge cases: one trial, zeros, empty input and a decimal comma
- the wording rules: no em dashes, no banned words and no colons in headings

The tab title shows PASS or FAIL with the count.

## Data storage

Data are saved in the browser's localStorage, on the student's own device only. Nothing is sent anywhere.

If the browser blocks storage, for example in a strict iframe, the app keeps the data in memory instead. A banner then asks the student to export before closing the page.

Students should export at the end of the session.

## Deploying on GitHub Pages

The app lives in the `TommyEBright.github.io` repository, in the `neuromuscular-lab/` folder.

1. Commit and push to `main`.
2. GitHub Pages publishes it within a minute or two at https://tommyebright.github.io/neuromuscular-lab/.

## Embedding in Canvas

In a Canvas page, open the HTML editor (the `</>` button) and paste:

```html
<iframe src="https://tommyebright.github.io/neuromuscular-lab/" title="Neuromuscular Function Lab" width="100%" height="820" style="border: 0; max-width: 100%;" allow="clipboard-write" loading="lazy"></iframe>
<p><a href="https://tommyebright.github.io/neuromuscular-lab/" target="_blank" rel="noopener">Open the Neuromuscular Function Lab in a new tab</a> (best on a phone).</p>
```

`allow="clipboard-write"` lets the "Copy summary" button work inside the iframe. If copying is still blocked, the app shows the text so students can copy it by hand.

On phones, the new-tab link gives a better experience than the iframe.
