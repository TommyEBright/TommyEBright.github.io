# Critical Writing Check (Sport and Exercise Science, Sports Therapy, Sports Rehabilitation)

A single-file, browser-only checker that looks for the absence of critical writing, levelled from Level 4 to Level 7, with an optional assessment brief.

## Privacy
Everything runs in the browser. There is no AI, no server and no API calls, and no text is stored or sent anywhere. Text, brief and settings are kept in the browser's localStorage, and "Clear my data" removes them. Opening a .docx loads mammoth.js, and opening a PDF loads pdf.js, both from cdnjs with integrity hashes. The file itself never leaves the device.

## Statistics (every level, every discipline)
- An r or R² without a 95% confidence interval is flagged and the student is asked for the interval.
- A p value without means (± SD), an effect size, or a confidence, credible or HPD interval is questioned. Means in the neighbouring sentence count; another result's r or d does not.
- At Level 7, effect sizes (d, g, OR, RR, % change) without an interval are also flagged.

## Subject areas
Students choose their discipline, grouped by programme: Sport and Exercise Science (Physiology, Biomechanics, Psychology, Nutrition, Strength and conditioning), Sports Therapy, Sports Rehabilitation, or Other or mixed. Methods vocabulary covers each discipline: biomechanics processing (Butterworth filters, cut-off frequency, residual analysis, cardan sequences), psychology instruments and qualitative analysis (CSAI-2, POMS, Likert scales, thematic analysis, IPA), nutrition tools and equations (food diaries, 24-hour recall, FFQ, Harris-Benedict, Schofield, Cunningham), and S&C (1RM prediction equations, RSI, velocity-based methods). The rules are the same; the feedback wording changes ("athlete" becomes "patient or client", "coach" becomes "clinician", and so on). Wording is in `CONFIG.fields`; a brief preset can set `field`. The vocabulary covers clinical writing too: case profile sections (patient presentation, subjective, objective assessment), clinical outcome measures (LEFS, KOOS, hop tests, Y-balance, goniometry, dynamometry, NPRS and others), clinical populations, and the MCID / MDC as measures of magnitude. Patient data that leans on a guideline or threshold ("below the recommended 90%") still needs a source.

## Levels
Each level runs every rule up to and including it.

| Level | Question | Adds |
|---|---|---|
| 4 | Is it supported and explained? | Presentation slips (missing space after a full stop, double spaces); Uncited statements (every statement of 4+ words without a citation, unless it is the student's own plan, application or reasoning following a cited sentence), citation and reference list mismatches, Vague attribution, unsupported claims, evidence not explained, study-by-study description, overclaiming, over-hedging, secondary citing, "valid and reliable" without evidence |
| 5 | Is it applied? | Reliability used as evidence of validity; monitoring that never says when re-testing happens; Evidence not applied to athletes, sport or practice; missing population context; unmatched comparison data; tests without reliability evidence or purpose; energy-system certainty; no prioritisation |
| 6 | Is it critical? | Description without evaluation, sources not compared, cause claimed from association, generic limitations, "significant" without size |
| 7 | Is it rigorous? | Methods not evaluated; effects without uncertainty (no CI); firm conclusions resting on one study; stricter synthesis thresholds |

If the brief's learning outcomes ask students to evaluate, analyse, appraise or justify, the "description without evaluation" check also runs at Levels 4 and 5. Feedback marks these items "From your brief".

## The brief
Students paste the brief or open a PDF, .docx or .txt file. The tool extracts the word limit (with ±%), the learning outcomes (LO lines), the marking criteria (short lines after a criteria heading) and key terms (repeated words and adjacent word pairs). Every field is shown for the student to correct. The brief drives:
- the word-limit check (full drafts only)
- a reminder of the outcome verbs
- an estimate of criterion coverage, which also counts headings
- a gentle "possibly off the brief" flag for paragraphs of 30 or more words that share no word with the key terms, criteria or outcomes

## Revising features
- **Before and after:** each check is compared with the previous one when the text has changed and the settings have not ("3 resolved, 1 new, 4 still there"). New items are tagged.
- **One paragraph at a time:** step through paragraphs with only that paragraph's feedback, revise it in place and check again. The draft is updated too.
- **Not relevant here?:** students hide an item only after choosing a reason. Hidden items stay hidden in that browser, and they can be shown again.
- **Make this claim critical:** students select any sentence (or the button on a feedback item). The tool reads the claim (uncited, one study, several sources or the student's own point; and whether it is about cause and effect, a test or a specific value) and sets numbered steps by level: Level 4 Find and Apply; Level 5 adds Compare; Levels 6 and 7 add Judge and Decide (Level 7 adds effect size, bias and confounding). Each step has a notes box. Search words built from the claim are shown as text to copy (never links, so nothing leaves the device). The chosen claim is highlighted with its paragraph, sentence and feedback numbers. When every step has notes (at least 3 words each), "Show an example built from my notes" joins the student's own notes into one labelled paragraph (Find, Compare, Judge, Apply, Decide) to show the shape of a critical argument; openers are in `CONFIG.critical.example`. Wording is in `CONFIG.critical`.
- **Main point check:** in the one-paragraph view (or when one paragraph is checked) students write the paragraph's point in one sentence. The tool compares its key words with the opening and closing sentences (thresholds in `CONFIG.mainPoint`). It never suggests wording. Main points appear in the summary as a reverse outline.
- **Reflection and summary:** three questions under the results, and a .txt summary of the top three, progress, hidden items and the student's answers.
- **Brief presets:** add a brief to `CONFIG.briefPresets` and share `https://tommyebright.github.io/critical-writing-check/?brief=KEY`. `sesh54` is included and sets Level 6.

## Editing
Rules can carry `byLevel` wording: `byLevel: { 6: { why, ask } }` applies from that level upwards, so the same issue is pitched differently at Levels 4 to 7.

All levels, rules, word lists, thresholds and messages are in the `CONFIG` object at the top of `index.html`. Each rule has a `minLevel`, and each level can override `thresholds`.

## Testing
`tools/probes.js` holds fixed paragraphs that must pass: 20 everyday uncited claims are caught at every level, cited and own-plan sentences are not, a reference-list mismatch is found, explained-but-not-critical writing is clean at Levels 4 and 5 and flagged at Level 6; a bolted-on "however" is still flagged at Level 6; genuinely critical writing is clean at Levels 6 and 7; a single study presented as fact is flagged at Level 6; Level 6 and 7 questions differ.
```bash
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc tools/probes.js
```
```bash
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc tools/run-tests.js -- test-samples/brief-SESH54.txt test-samples/S*.txt
```
This prints the item count per sample at each level. Current results with the SESH54 brief:

| Draft | Items (L4 / L5 / L6 / L7) |
|---|---|
| Strong drafts | 1 / 1 / 1 / 2 to 4 (the 1 is the word count, because the samples are excerpts) |
| Mixed drafts | 2 to 4 / 6 to 7 / 7 / 8 to 9 |
| Weak drafts | 14 to 15 / 23 to 24 / 26 to 29 / 27 to 30 |

## Known limits
- Results (by heading, by content such as "Table 1", "±", "p <", or chosen by the student for an extract) are treated as the student's own data: no citation, test or population flags. In Methods, the student's own procedure needs no citation, but an established protocol, equation, scale, guideline or criterion (Bruce protocol, Siri equation, Borg scale, ACSM guidelines, "VO2max was accepted when...") is flagged if it has no source (rule `methodsCite`).
- Before flagging an uncited sentence the tool reads its neighbours: it is not flagged if it continues discussing the source cited just before it (shares a quarter of its key words, or starts "This/Therefore/However"), or if the next sentence supports it ("For example, Smith (2019)..."). Three or more uncited sentences in one paragraph become one item, all highlighted under one number.
- The brief reader handles word ranges, targets with ±%, maximums ("max 1500 words", "1800 words maximum"), outcomes labelled LO1, ILO1, LO a) or listed under an outcomes heading (or, if none, the task sentences), criteria under headings such as "Marking criteria", "Grading rubric" or "How you will be marked" (rubric rows are cut before their weighting), and criteria written as prose ("Marks will be awarded for…"). Tested on five brief styles in `test-samples/brief-*.txt`. Unusual layouts may still need the student to correct the fields.
- Criteria about how to write (for example "use of evidence") cannot be found by keyword and are shown as "check this one yourself".
- A short opening sentence followed directly by a cited sentence is treated as a topic sentence and not flagged.
- The reference cross-check handles author-date styles only (not numbered styles), and matches on first surname and year.
- These are pattern matches. Expect false positives and misses.
- Brief extraction depends on layout. PDF tables can come out in an odd order, which is why students check the fields.
- Criterion coverage is a keyword estimate.
