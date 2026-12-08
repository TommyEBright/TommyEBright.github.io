// Fixed probes for level differentiation. Each expectation must hold, or the script reports FAIL.
// macOS: /System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc tools/probes.js
var isNode = typeof require === "function";
var read = isNode ? (p => require("fs").readFileSync(p, "utf8")) : readFile;
var out = isNode ? console.log : print;
var html = read("index.html");
var cfg = html.slice(html.indexOf("const CONFIG"), html.indexOf("/* ===== CONFIG END"));
var eng = html.slice(html.indexOf("/* ===== ENGINE START"), html.indexOf("/* ===== ENGINE END"));
var api = (0, eval)("(function(){" + cfg + "\n" + eng + "\nreturn {analyse:analyse};})()");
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
out(fails ? fails + " failed" : "all passed");
