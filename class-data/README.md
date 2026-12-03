# Class Data

Pools a whole class's results from every tool in the suite (Force, Kinematic, EMG, COP and Projectile Analysis).

1. Each student labels their trials (participant, condition, side) and saves **Export → Class file** from their tool. Every tool writes the same columns (`../suite.js`): tool, participant, condition, side, trial, file, test, variable, value, unit, n.
2. The tutor drops everyone's class files into Class Data.
3. Choose the tool, test and result, and what to compare (conditions, left vs right, or both). Each participant's trials are averaged first, so each person counts once. Two levels are compared within participants: mean difference, SD, 95% CI (t distribution), Cohen's dz and, for sides, mean asymmetry ((higher − lower) ÷ higher × 100).
4. Download one row per participant (for SPSS/R/Excel) or every value. **Hide names** replaces participants with P01, P02...

Units are as each tool saves them: Force Analysis per kg of body mass, COP Analysis in body weights, EMG in %MVIC. Nothing is uploaded.
