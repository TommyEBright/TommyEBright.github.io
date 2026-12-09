// Fixed probes for level differentiation. Each expectation must hold, or the script reports FAIL.
// macOS: /System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc tools/probes.js
var isNode = typeof require === "function";
var read = isNode ? (p => require("fs").readFileSync(p, "utf8")) : readFile;
var out = isNode ? console.log : print;
var html = read("index.html");
var cfg = html.slice(html.indexOf("const CONFIG"), html.indexOf("/* ===== CONFIG END"));
var eng = html.slice(html.indexOf("/* ===== ENGINE START"), html.indexOf("/* ===== ENGINE END"));
var api = (0, eval)("(function(){" + cfg + "\n" + eng + "\nreturn {analyse:analyse,claimRoute:claimRoute,parseBrief:parseBrief,personalise:personalise,CONFIG:CONFIG};})()");
var P = {
  A: "High-intensity running declines late in female matches [REF: A] and [REF: B]. This suggests fatigue matters for midfielders, so this athlete's conditioning should target repeated efforts.",
  B: "High-intensity running declines late in female matches [REF: A]. However, players also run less in the second half [REF: B]. This suggests fatigue matters for this athlete.",
  C: "Late-match declines in high-intensity running are reported in female players [REF: A], whereas [REF: B] found the decline disappeared once substitutions and match state were controlled. Because A used a single club's GPS data without accounting for tactics, B's design is more convincing, so the decline for this athlete may be contextual rather than physiological.",
  E: "[REF: A] studied 20 female players and found high-intensity running fell by [X]% in the final 15 minutes, which shows that players fatigue."
};
var ids = (p, L) => api.analyse(P[p], L, { mode: "part" }).items.map(i => i.ruleId);
var fails = 0;
function expect(name, ok) { out((ok ? "pass " : "FAIL ") + name); if (!ok) fails++; }
expect("A (explained, not critical) clean at Level 4 and 5", !ids("A", 4).length && !ids("A", 5).length);
expect("A flagged for description at Level 6", ids("A", 6).includes("describe"));
expect("B ('however' bolted on) flagged at Level 6", ids("B", 6).includes("describe"));
expect("C (genuinely critical) clean at Level 6", !ids("C", 6).length);
expect("C clean at Level 7", !ids("C", 7).length);
expect("E (one study as fact) flagged at Level 6", ids("E", 6).includes("describe") && ids("E", 6).includes("settled"));
expect("E clean at Level 4", !ids("E", 4).length);
var why = L => (api.analyse(P.A, L, { mode: "part" }).items.find(i => i.ruleId === "describe") || {}).ask;
expect("Level 6 and 7 'describe' questions differ", why(6) && why(7) && why(6) !== why(7));
// ---------- basics: uncited claims must be caught at every level; cited or own-plan sentences must not ----------
var uncited = ["Creatine supplementation increases muscle phosphocreatine stores.", "Elite sprinters have a greater proportion of type II muscle fibres.", "Caffeine improves endurance performance by reducing perceived exertion.", "Female athletes are at greater risk of ACL injury than male athletes.", "VO2max is the best predictor of endurance performance.", "Lactate threshold is a strong determinant of marathon performance.", "Heat acclimation takes around 10 to 14 days.", "Studies have found that cold water immersion reduces muscle soreness.", "It is widely accepted that stretching does not prevent injury.", "Altitude training leads to increased haemoglobin mass.", "Most injuries in football occur in the final 15 minutes.", "Carbohydrate is the main fuel during high-intensity exercise.", "Sleep deprivation impairs sprint performance.", "Strength training enhances running economy.", "Youth athletes should not lift heavy weights.", "The Yo-Yo test is commonly used in football.", "Recovery between sprints depends on aerobic fitness.", "Hamstring injuries are the most common injury in professional football.", "Elite rowers typically produce over 400 W during a 2000 m race.", "According to the literature, plyometric training improves jump height."];
var fine = ["Creatine supplementation increases muscle phosphocreatine stores (Smith et al., 2019).", "Caffeine improves endurance performance (Jones and Brown, 2020; Lee, 2021).", "Hamstring injuries are common in professional football [12].", "Smith (2019) reported that heat acclimation takes 10 to 14 days.", "Creatine increases phosphocreatine stores (Smith, n.d.).", "This report will evaluate the tests used to monitor the athlete.", "The athlete will complete a 30-15 Intermittent Fitness Test in week one.", "In this essay, I argue that recovery should be individualised."];
var basic = (t, L) => api.analyse(t, L, { mode: "part" }).items.some(i => i.ruleId === "unsupported" || i.ruleId === "vague");
[4, 5, 6, 7].forEach(L => {
  var missed = uncited.filter(t => !basic(t, L)), wrong = fine.filter(t => basic(t, L));
  expect("Level " + L + ": all " + uncited.length + " uncited claims caught" + (missed.length ? " (missed: " + missed.join(" | ") + ")" : ""), !missed.length);
  expect("Level " + L + ": no cited or own-plan sentence flagged" + (wrong.length ? " (" + wrong.join(" | ") + ")" : ""), !wrong.length);
});
var refDoc = "Discussion\nCreatine increases phosphocreatine stores (Smith et al., 2019; Jones and Brown, 2020). Kreider (2017) reported similar results.\nReferences\nSmith, A. and Lee, B. (2019) Creatine. Journal, 1, 1-10.\nJones, D. and Brown, E. (2020) Loading. Journal, 4, 5-9.\nPeters, F. (2015) Unused. Journal, 1, 1-2.";
var rd = api.analyse(refDoc, 4, { mode: "full" }).items.filter(i => i.ruleId === "refs").map(i => i.detected).join(" ");
expect("Reference check: Kreider 2017 missing, Peters 2015 unused, nothing else", /Kreider 2017/.test(rd) && /Peters 2015/.test(rd) && !/Smith|Jones/.test(rd));
// ---------- "Make this critical" routes ----------
var rt = (t, L) => api.claimRoute(t, L);
expect("Route: uncited causal claim read as uncited + cause and effect", rt("Strength training enhances running economy.", 6).base === "uncited" && rt("Strength training enhances running economy.", 6).feature === "causal");
expect("Route: grouped citation counts as several sources", rt("The Yo-Yo test is valid and reliable (Bangsbo et al., 2008; Krustrup, 2003).", 6).base === "multi");
expect("Route: one cited study asks for a second study", rt("Roberts et al. (2015) showed that cold water immersion blunted strength gains.", 6).steps[0].prompt.indexOf("second study") >= 0);
expect("Route: Level 4 shows Find and Apply, Level 6 adds Compare, Judge and Decide", rt("Creatine increases strength.", 4).steps.length === 2 && rt("Creatine increases strength.", 6).steps.length === 5);
expect("Route: search words drop reporting verbs", rt("Roberts et al. (2015) showed that cold water immersion blunted strength gains.", 6).searches[0].indexOf("showed") < 0);
// ---------- checks added after reviewing a real draft ----------
var has = (t, L, id, mode) => api.analyse(t, L, { mode: mode || "part" }).items.some(i => i.ruleId === id);
expect("Reliability used as validity is caught", has("The test showed a typical error of 1.3% in trained rowers (Treff et al., 2021). This means that the test has high validity for this athlete.", 5, "relvalid"));
expect("Reliability then genuine validity evidence is not flagged", !has("The test showed a typical error of 1.3% (Treff et al., 2021) and correlated with race time (r = 0.9). This means it is valid for this athlete.", 5, "relvalid"));
expect("Missing space after a full stop is caught", has("Rowing needs aerobic power (Smith, 2020).Therefore training should be aerobic for this athlete.", 4, "presentation"));
expect("Monitoring without timing is flagged", has("Results\nCreatine increases power (Smith, 2019).\nMonitoring and progression\nThe test will be repeated regularly to track progress.", 5, "retest", "full"));
expect("Monitoring with weeks is not flagged", !has("Results\nCreatine increases power (Smith, 2019).\nMonitoring and progression\nThe test will be repeated in week 6, after the regatta.", 5, "retest", "full"));
expect("Race distances and HRmax percentages are not demand values", !has("For the athlete, lactate in the final 500m shows pacing, and stages at 70 and 80% HRmax predict the 2000m (Otter et al., 2015).", 6, "population") && !has("If power declines at the % HRmax (80 and 90%) stages, more aerobic work may help this athlete.", 6, "energy"));
expect("Critique of reliability is not read as a causal claim", !has("However, Clark et al. (2026) used no cross-validation, which reduces the reliability of the prediction.", 6, "causal"));
// ---------- reading briefs in different formats (test-samples/brief-*.txt) ----------
var pb = f => api.parseBrief(read("test-samples/brief-" + f + ".txt"));
var b1 = pb("essay-numbered-LOs"), b2 = pb("lab-report-rubric"), b3 = pb("prose-only"), b4 = pb("reflective-lettered-LOs"), b5 = pb("SESH54");
expect("Brief: word range 2500 to 3000", b1.wordMin === 2500 && b1.wordMax === 3000);
expect("Brief: numbered outcomes and 4 criteria", b1.los.length === 3 && b1.criteria.length === 4);
expect("Brief: ILO outcomes and rubric rows cut before weightings", b2.los.length === 2 && b2.criteria.join("|") === "Introduction and rationale|Methods|Results and data presentation|Discussion and critical evaluation|Referencing");
expect("Brief: \"max 1500 words\" is a maximum only", b3.wordMin === 0 && b3.wordMax === 1500);
expect("Brief: criteria from prose (\"marks will be awarded for\")", b3.criteria.length === 3);
expect("Brief: lettered LOs, \"words maximum\", \"How you will be marked\"", b4.wordMax === 1800 && b4.los.length === 2 && b4.criteria.length === 3 && b4.verbs.indexOf("reflect critically") >= 0);
expect("Brief: SESH54 keeps its 5 criteria, no table header", b5.criteria.length === 5 && b5.criteria.indexOf("What you should demonstrate") < 0);
expect("Brief: every format yields at least 4 key terms", [b1, b2, b3, b4, b5].every(b => b.keyTerms.length >= 4));
// ---------- lab reports and context ----------
var lab = api.analyse(read("test-samples/lab-report-mixed.txt"), 6, { mode: "full" });
var labIn = sec => lab.items.filter(i => i.p != null && lab.doc.paras[i.p].section === sec && (i.ruleId === "unsupported" || i.ruleId === "testLink" || i.ruleId === "population"));
expect("Lab report: no citation, purpose or population flags in methods or results", !labIn("methods").length && !labIn("results").length);
expect("Lab report: uncited claim in the introduction is still caught", labIn("intro").length === 1);
expect("Lab report: three uncited discussion sentences become one item", lab.items.filter(i => i.ruleId === "unsupported" && lab.doc.paras[i.p].section === "demands").length === 1);
var unc = (t, o) => api.analyse(t, 4, Object.assign({ mode: "part" }, o || {})).items.filter(i => i.ruleId === "unsupported").length;
expect("Extract with Table and mean values is read as results", unc("VO2max was 58.4 mL/kg/min (Table 1). Heart rate peaked at 194 bpm and lactate reached 9.8 mmol/L.") === 0);
expect("Extract marked as Results by the student is not asked for citations", unc("Heart rate peaked at 194 bpm. Lactate reached 9.8 mmol/L at the end of the final stage.", { section: "results" }) === 0);
expect("A claim followed by \"For example, Author (year)\" is not flagged", unc("Elite runners typically have a very high aerobic capacity. For example, Saltin and Astrand (1967) reported high values in elite endurance athletes.") === 0);
expect("A sentence continuing the cited sentence before it is not flagged", unc("Creatine loading raises muscle phosphocreatine (Hultman et al., 1996). The rise in muscle phosphocreatine is largest in people with low starting levels.") === 0);
expect("An unrelated uncited sentence after a cited one is still flagged", unc("Creatine loading raises muscle phosphocreatine (Hultman et al., 1996). Caffeine reduces perceived exertion during endurance exercise.") === 1);
// ---------- methods: established sources need citing, own procedure does not ----------
var mc = t => api.analyse(t, 4, { mode: "part", section: "methods" }).items.filter(i => i.ruleId === "methodsCite").length;
var mFlag = ["Participants completed the Bruce protocol on a treadmill.", "Lactate threshold was determined using the Dmax method.", "Body density was calculated using the Durnin and Womersley equation.", "Testing followed ACSM guidelines for graded exercise testing.", "Aerobic capacity was estimated with the Astrand test.", "Skinfolds were measured according to ISAK procedures.", "Ratings of perceived exertion were recorded using the Borg scale.", "VO2max was accepted when the respiratory exchange ratio exceeded 1.10."];
var mOk = ["The participant completed an incremental treadmill test starting at 10 km/h.", "Heart rate was recorded every 15 seconds.", "Blood samples were taken from the earlobe at the end of each stage.", "Body fat was estimated using the Siri equation (Siri, 1961).", "Participants rested for 10 minutes before testing began.", "Data were analysed in Excel and are shown in Table 1."];
expect("Methods: uncited protocols, equations, scales, guidelines and criteria are flagged", mFlag.every(t => mc(t) === 1));
expect("Methods: own procedure and cited sources are not flagged", mOk.every(t => mc(t) === 0));
// ---------- other subject areas: rehabilitation and therapy ----------
var rh = (L, field) => api.analyse(read("test-samples/rehab-case-mixed.txt"), L, { mode: "full", field: field });
var r6 = rh(6, "rehab");
expect("Rehab: the patient presentation section is read as the case profile, not uncited claims", !r6.items.some(i => i.ruleId === "unsupported" && i.p != null && r6.doc.paras[i.p].section === "profile"));
expect("Rehab: outcome measures (LEFS, hop test) need a source in methods", r6.items.some(i => i.ruleId === "methodsCite"));
expect("Rehab: \"below the recommended 90%\" about the patient still needs a source", r6.items.some(i => i.ruleId === "unsupported" && (i.also || []).concat(i.s).some(sj => /recommended/.test(r6.doc.paras[i.p].sentences[sj].text))));
var asks = r => r.items.map(i => i.why + " " + i.ask).join(" ");
var ap = (field) => api.analyse("Strength training improves tendon stiffness (Kubo et al., 2001). Eccentric loading reduces tendon pain (Alfredson et al., 1998).", 5, { mode: "part", field: field });
expect("Rehab wording uses patient or client, not athlete", /patient or client/.test(asks(rh(5, "rehab")) + asks(ap("rehab"))) && !/\bathlete/.test(asks(ap("rehab"))));
expect("Sport wording still says athlete", /athlete/.test(asks(ap("physiology"))));
expect("\"return to sport\" is never rewritten", api.personalise("before return to sport", "rehab") === "before return to sport");
expect("MCID counts as a magnitude", !api.analyse("The LEFS score improved by 12 points, above the MCID (Binkley et al., 1999).", 6, { mode: "part", field: "rehab" }).items.some(i => i.ruleId === "binary"));
expect("Rehab route prompts use patient or client", api.claimRoute("Eccentric loading reduces tendon pain.", 6, "rehab").steps.some(s => /patient or client/.test(s.prompt)));
// ---------- the seven disciplines ----------
expect("Seven disciplines across three programmes", ["physiology", "biomechanics", "psychology", "nutrition", "sandc", "therapy", "rehab"].every(k => api.CONFIG.fields[k]) && new Set(Object.values(api.CONFIG.fields).map(f => f.programme)).size >= 3);
var meth = (t) => api.analyse(t, 4, { mode: "part", section: "methods" }).items.filter(i => i.ruleId === "methodsCite").length;
expect("Biomechanics: uncited filter and cut-off are flagged", meth("Marker trajectories were filtered with a fourth-order low-pass Butterworth filter at 6 Hz.") === 1);
expect("Psychology: uncited inventory and thematic analysis are flagged", meth("Participants completed the Competitive State Anxiety Inventory-2.") === 1 && meth("Interviews were analysed using reflexive thematic analysis.") === 1);
expect("Psychology: cited thematic analysis is not flagged", meth("Interviews were analysed using reflexive thematic analysis (Braun and Clarke, 2019).") === 0);
expect("Nutrition: uncited food diary and RMR equation are flagged", meth("Energy intake was assessed using a three-day weighed food diary.") === 1 && meth("Resting metabolic rate was estimated using the Harris-Benedict equation.") === 1);
var res = (t) => api.analyse(t, 6, { mode: "part", section: "results" }).items.filter(i => i.ruleId === "unsupported").length;
expect("Psychology: interview quotes in results are not asked for citations", res("Three themes were generated. Participant 4 described feeling frozen before penalties. \"I just wanted it to be over,\" said Participant 2.") === 0);
var unc = (t) => api.analyse(t, 4, { mode: "part" }).items.filter(i => i.ruleId === "unsupported").length;
expect("Uncited claims caught in psychology, nutrition and biomechanics", unc("Imagery improves free-throw accuracy in basketball players.") === 1 && unc("Low energy availability impairs bone health in female athletes.") === 1 && unc("Greater knee valgus during landing increases ACL injury risk.") === 1);
var w = f => api.personalise("Is the evidence from athletes like yours, and what would a coach do?", f);
expect("Wording: therapy and rehab say patient or client and clinician", /patients or clients/.test(w("therapy")) && /clinician/.test(w("rehab")));
expect("Wording: biomechanics says performers, nutrition says clients", /performers/.test(w("biomechanics")) && /clients/.test(w("nutrition")));
expect("Wording: physiology and psychology say athletes or participants; S&C keeps athletes and coach", /athletes or participants/.test(w("physiology")) && /athletes or participants/.test(w("psychology")) && /athletes like yours, and what would a coach/.test(w("sandc")));
expect("Wording never doubles up (\"or participants or participants\")", Object.keys(api.CONFIG.fields).every(f => !/\b(\w+) or \1\b|or (\w+) or \2\b/.test(api.personalise("Which study, with which athletes or participants, and what would the athlete, coach or practitioner do?", f))));
// ---------- statistics ----------
var st = (t, L) => api.analyse(t, L || 4, { mode: "part" }).items.map(i => i.ruleId);
expect("r without a 95% CI is flagged at every level", [4, 5, 6, 7].every(L => st("Sprint time was related to jump height (r = -0.78) in academy players (Smith, 2020).", L).includes("rci")));
expect("r written as r=–0.73 or R² = 0.41 is flagged", st("The test predicted time, with r=–0.73 (Otter et al., 2015).").includes("rci") && st("Body mass explained performance (R² = 0.41) in rowers (Jones, 2018).").includes("rci"));
expect("r with a 95% CI or bracketed interval is not flagged", !st("Sprint time was related to jump height (r = -0.78, 95% CI -0.90 to -0.55) (Smith, 2020).").includes("rci") && !st("Grip strength correlated with function (r = 0.62 [0.41, 0.77]) in older adults (Lee, 2019).").includes("rci"));
expect("p value on its own is questioned", st("Anxiety was lower after the imagery intervention (p < 0.05) (Brown, 2021).").includes("pvalue"));
expect("p value is still questioned when only a different result's r is nearby", api.analyse("Self-confidence was related to performance (r = 0.48). Anxiety was lower after the imagery intervention (p < 0.05).", 4, { mode: "part", section: "results" }).items.some(i => i.ruleId === "pvalue"));
expect("p value with means, effect size, CI or HPD is not questioned", !st("Anxiety fell from 24.1 ± 3.2 to 19.8 ± 2.9 after imagery (p = 0.01) (Brown, 2021).").includes("pvalue") && !st("Pain decreased (p = 0.03, d = 0.62, 95% CI 0.10 to 1.14) (Green, 2020).").includes("pvalue") && !st("Strength rose by 8 kg (p = 0.02, 95% HPD 3 to 13 kg) (Hall, 2022).").includes("pvalue"));
expect("\"significant (p < .05)\" gives one item, not two", st("There was a significant improvement in jump height (p < 0.05) (Hall, 2022).", 6).filter(x => x === "pvalue" || x === "binary").length === 1);
expect("Level 7 effect size without CI works (d = 0.4)", st("Caffeine improved time-trial performance (d = 0.4) in trained cyclists (Grgic, 2019).", 7).includes("uncertainty"));
out(fails ? fails + " failed" : "all passed");
