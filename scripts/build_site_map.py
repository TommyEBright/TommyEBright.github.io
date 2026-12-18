#!/usr/bin/env python3
"""Generate site-map.html and insert a navigation block into every mapped page.

Edit GROUPS below, then run:  python3 scripts/build_site_map.py
Safe to re-run: the injected block is wrapped in markers and replaced each time.

Each page is (path, label) or (path, label, False). The label is the link text in
the site map. False means the page is listed but gets no footer navigation block
(used for apps, slide decks and pages with their own navigation).
A group with hub None has a plain heading; a section titled the same as its group
is listed without a sub-heading.
"""
import os, re, html
from urllib.parse import quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
START, END = "<!-- SITE-NAV:START -->", "<!-- SITE-NAV:END -->"

# (group, hub page, [(section title, [pages])])
GROUPS = [
 ('Biomechanics', 'pages/biomechanics-hub.html', [
  ('Tool pages', [
    ('lab.html', 'Biomechanics Tools', False),
  ]),
  ('Level 4 course notes', [
    ('pages/biomechanics-hub.html', 'Biomechanics'),
    ('pages/biomechanics/index.html', 'Biomechanics, coming soon'),
    ('pages/biomechanics/01-intro.html', 'Introduction to Biomechanics'),
    ('pages/biomechanics/02-qualitative.html', 'Qualitative Phase Analysis'),
    ('pages/biomechanics/03-neuromuscular.html', 'Neuromuscular System'),
    ('pages/biomechanics/04-palpation.html', 'Anatomical Palpation'),
    ('pages/biomechanics/05-planes.html', 'Planes, Axes, Levers & Centre of Mass'),
    ('pages/biomechanics/06-linear-kinematics.html', 'Linear Kinematics'),
    ('pages/biomechanics/07-angular-kinematics.html', 'Angular Kinematics'),
    ('pages/biomechanics/08-assessment1.html', 'Assessment Guide: Kinematic Sprint Analysis'),
    ('pages/biomechanics/09-linear-kinetics.html', 'Linear Kinetics'),
    ('pages/biomechanics/10-force-time.html', 'Force-Time Analysis'),
    ('pages/biomechanics/11-work-energy.html', 'Work, Energy and Power'),
    ('pages/biomechanics/12-assessment2.html', 'Assessment Guide: Kinetic Lab Report'),
    ('pages/biomechanics/level4.html', 'Level 4 Biomechanics'),
  ]),
  ('SESC02 · Kinematics', [
    ('planes-axes-levers.html', 'Planes, Axes & Levers'),
    ('camera-setup.html', '2D Camera Set-up'),
    ('marker-placement.html', 'Marker Placement Explorer'),
    ('sesc02-qualitative-phase-analysis.html', 'Qualitative Phase Analysis Tool'),
    ('sesc02-phase-analysis.html', 'Qualitative Phase Analysis'),
    ('sesc02-pva-explorer.html', 'Position, Velocity and Acceleration', False),
    ('sesc02-integration-explorer.html', 'Integration: Acceleration to Velocity to Position', False),
    ('sesc02-linear-kinematics.html', 'Linear Kinematics of a Sprint'),
    ('sesc02-sprint-kinematics.html', 'Sprint Linear Kinematic Analysis Tool'),
    ('sesc02-video-analysis.html', 'Kinematic Video Analyser'),
    ('video-analyser/index.html', 'Kinematic Analysis', False),
    ('2d-vs-3d-explorer.html', '2D vs 3D Explorer', False),
  ]),
  ('SESD52 / SESH52 · Kinetics & kinematics', [
    ('sesd52-kinematics-kinetics.html', 'Kinematics and Kinetics'),
    ('kinetics-kinematics-sort.html', 'SESH52 | Kinetics, kinematics and the depth jump'),
    ('mechanism-to-measurement.html', 'Mechanism to Measurement'),
  ]),
  ('SESD56 · Force, power & training', [
    ('developing-power.html', 'Developing Power', False),
    ('imtp-analyser.html', 'Isometric Force–Time Analyser'),
    ('vbt.html', 'Velocity-Based Training', False),
    ('coaching-cards.html', 'Coaching Cards'),
    ('signal-explainer/index.html', 'Sampling and Filtering', False),
    ('force-analyser/index.html', 'Force Analysis', False),
    ('force-explainer/index.html', 'Force to Motion', False),
    ('kinematic-explainer/index.html', 'Position to Motion', False),
    ('emg-explainer/origin.html', 'Where the Signal Comes From (nervous system Part 2)', False),
    ('emg-explainer/index.html', 'Signal to Activation (nervous system Part 3)', False),
    ('screening-protocol-builder.html', 'Screening Protocol Builder'),
  ]),
  ('Field testing & jump analysis', [
    ('Matt Examples/CMJIMTP.html', 'CMJ & IMTP Analysis'),
    ('Matt Examples/sport-science-reports.html', 'Field Based Testing'),
    ('jump-profiler.html', 'Jump Profiler (RSEH51)', False),
  ]),
  ('Force platform and EMG analysis', [
    ('cop-analyser/index.html', 'COP Analysis', False),
    ('cop-explainer/index.html', 'Force to Footprint', False),
    ('emg-analyser/index.html', 'EMG Analysis', False),
    ('joint-analyser/index.html', 'Joint Moment Analysis', False),
    ('joint-explainer/index.html', 'Segment to Moment', False),
    ('joint-explainer/power.html', 'Moment to Power', False),
  ]),
  ('Tools & activities', [
    ('projectile-analyser/index.html', 'Projectile Motion', False),
    ('projectile-explainer/index.html', 'Release to Landing', False),
    ('tools/biomechanics/projectile.html', 'Projectile Motion Explorer'),
    ('paper-ball-challenge.html', 'Paper Ball Challenge'),
    ('analyst-challenge/index.html', 'Analyst Challenge (performance analysis)', False),
  ]),
 ]),
 ('Physiology', 'teaching.html#physiology', [
  ('Tool pages', [
    ('physiology-tools.html', 'Physiology Tools', False),
  ]),
  ('RSEC01 · Nervous system', [
    ('nervous-system-deck/', 'The Nervous System (lecture slides)', False),
    ('nervous-system-deck/presenter.html', 'The Nervous System (presenter view)', False),
    ('emg-explainer/nervous-system.html', 'The Nervous System (Part 1)', False),
    ('emg-explainer/escape-room.html', 'Lockdown at the Neuro Lab (Part 1 escape room)', False),
    ('neuromuscular-lab/index.html', 'Neuromuscular Function Lab (practical)', False),
  ]),
  ('SESC53 · Endocrine system', [
    ('endocrine-deck/', 'The Endocrine System (lecture slides)', False),
    ('endocrine-deck/presenter.html', 'The Endocrine System (presenter view)', False),
    ('endocrine-explainer/index.html', 'The Endocrine System', False),
    ('endocrine-explainer/game.html', 'Homeostasis HQ (endocrine game)', False),
  ]),
  ('Cardiovascular system', [
    ('cardio-explainer/index.html', 'The Cardiovascular System', False),
  ]),
  ('Respiratory system', [
    ('resp-explainer/index.html', 'The Respiratory System', False),
  ]),
  ('SESH58 · Nutrition Lab', [
    ('sesh58-nutrition-lab/index.html', 'SESH58 Nutrition Lab'),
    ('sesh58-nutrition-lab/fuel-calculator.html', 'Energy Availability and Fuelling'),
    ('sesh58-nutrition-lab/diet-analyser.html', 'Diet Recall Analyser'),
    ('sesh58-nutrition-lab/feedback-builder.html', 'Athlete Feedback Builder'),
    ('sesh58-nutrition-lab/portfolio-checker.html', 'Portfolio Planner and Checker'),
    ('sesh58-nutrition-lab/quiz.html', 'Nutrition for Adaptation Quiz'),
    ('sesh58-nutrition-lab/reflection.html', 'Reflective Writing Scaffold'),
    ('caffeine-fatigue-practical.html', 'Caffeine and Fatigue Practical', False),
  ]),
  ('SESD57 · Nutrition for aerobic performance', [
    ('sesd57-aerobic-deck/index.html', 'Nutrition for Aerobic Performance (lecture deck)'),
    ('sesd57-aerobic-deck/presenter.html', 'Nutrition for Aerobic Performance (presenter view)', False),
    ('sesd57-aerobic-deck/fuelling-calculator.html', 'Endurance Fuelling Calculator', False),
  ]),
  ('SESD57 · Hydration', [
    ('sweat-loss-calculator.html', 'Sweat Loss and Fluid Replacement Calculator', False),
  ]),
  ('Level 4 lecture decks', [
    ('energy-systems-deck/index.html', 'Introduction to Energy Systems', False),
    ('energy-systems-deck/presenter.html', 'Introduction to Energy Systems (presenter view)', False),
    ('cv-testing-deck/index.html', 'Cardiovascular Function and Testing', False),
    ('cv-testing-deck/presenter.html', 'Cardiovascular Function and Testing (presenter view)', False),
    ('resp-deck/index.html', 'Respiratory Function and Testing', False),
    ('resp-deck/presenter.html', 'Respiratory Function and Testing (presenter view)', False),
  ]),
  ('SESH54 · Needs analysis and environmental physiology', [
    ('sesh54-needs-analysis/index.html', 'Needs Analysis Studio'),
    ('sesh54-altitude-lab/index.html', 'Altitude Lab', False),
    ('sesh54-thermal-lab/index.html', 'Thermal Lab', False),
  ]),
  ('Exercise physiology & cardiac', [
    ('pulse-lab/index.html', 'Pulse Lab (phone HRV app)', False),
    ('Matt Examples/SESH54_endurance_lab.html', 'Endurance Adaptations Lab'),
    ('Matt Examples/blood-lactate-analysis.html', 'Exercise Thresholds Analysis'),
    ('Matt Examples/trimp.html', 'Training Load Calculator'),
    ('Matt Examples/load-monitor.html', 'Team Load Monitor (GPS and session RPE)'),
    ('Matt Examples/asr-profiler.html', 'Speed Reserve Profiler'),
    ('Matt Examples/asr-programming.html', 'ASR Programming Guide'),
    ('sesh54-asr-deck/index.html', 'MAS and the Anaerobic Speed Reserve (slides)', False),
    ('sesh54-asr-deck/presenter.html', 'MAS and the Anaerobic Speed Reserve (presenter view)', False),
    ('sesh54-fatigue-deck/index.html', 'Fatigue and Human Performance, Zig vs Sam (slides)', False),
    ('sesh54-fatigue-deck/presenter.html', 'Fatigue and Human Performance, Zig vs Sam (presenter view)', False),
  ]),
 ]),
 ('Research, statistics & teaching', 'research-projects.html', [
  ('Tool pages', [
    ('research-skills.html', 'Professional & Research Skills', False),
  ]),
  ('Teaching & research', [
    ('teaching.html', 'Teaching & Learning'),
    ('research.html', 'Research'),
    ('research-projects.html', 'Research & Projects, Bright & Ellis'),
    ('project.html', 'Projects'),
    ('research-philosophy/index.html', 'Research Philosophy Explorer'),
    ('critical-writing-check/index.html', 'Critical Writing Check', False),
  ]),
  ('MRes Stats Lab', [
    ('mres-stats-lab/index.html', 'MRes Stats Lab'),
    ('mres-stats-lab/p-values.html', 'p-value Simulator'),
    ('mres-stats-lab/power.html', 'Power Planner'),
    ('mres-stats-lab/ci-dance.html', 'Dance of the CIs'),
    ('mres-stats-lab/bayes-rule.html', "Bayes' Rule Lab"),
    ('mres-stats-lab/bayes-factor.html', 'Bayes Factor Explorer'),
    ('mres-stats-lab/priors.html', 'Prior Lab'),
    ('mres-stats-lab/mcmc.html', 'MCMC Playground'),
    ('mres-stats-lab/loo.html', 'LOO Lab'),
    ('mres-stats-lab/residuals.html', 'Residual Detective'),
    ('mres-stats-lab/equivalence.html', 'Equivalence Tester'),
    ('mres-stats-lab/show-the-data.html', 'Show the Data'),
    ('mres-stats-lab/two-lenses.html', 'Two Lenses'),
    ('mres-stats-lab/fix-the-results.html', 'Fix the Results'),
  ]),
  ('Statistics & research design (Matt Examples)', [
    ('Matt Examples/vra-lab.html', 'Validity, Reliability and Agreement'),
    ('Matt Examples/outbreak_lab.html', 'Outbreak Lab: A Statistical Escape'),
    ('Matt Examples/stats_escape_room_v2.html', 'Statistics Arena - Escape Room Enhanced'),
    ('Matt Examples/research design studio.html', 'Research Design Studio'),
  ]),
  ('SESD55 · Decks', [
    ('sesd55-quant-deck/index.html', 'Quantitative data analysis'),
    ('sesd55-quant-deck/presenter.html', 'Quantitative data analysis (presenter view)'),
    ('ael-seminar-deck/index.html', 'The AEL Study', False),
    ('ael-seminar-deck/presenter.html', 'The AEL Study (presenter view)', False),
  ]),
 ]),
 ('Outreach · CASES Poster Day', None, [
  ('Outreach · CASES Poster Day', [
    ('cases-poster-deck/index.html', 'CASES School Poster Competition 2026-27 (slides)'),
    ('cases-poster-deck/presenter.html', 'CASES School Poster Competition 2026-27 (presenter view)', False),
    ('CASES_Jump_Lab.html', 'CASES Jump Lab (biomechanics)', False),
    ('CASES_Physiology_Lab.html', 'CASES Physiology Lab', False),
    ('cases-physiology-deck/index.html', 'CASES Physiology Slides'),
    ('cases-physiology-deck/presenter.html', 'CASES Physiology Slides (presenter view)', False),
  ]),
 ]),
]

# deliberately left out: a redirect, a test page and a duplicate of tools/biomechanics/projectile.html
SKIP = ('kick-analyser/index.html', 'pulse-lab/tests.html', 'tools/projectile.html')

def title(path):
    t = open(os.path.join(ROOT, path.split("#")[0]), encoding="utf-8", errors="ignore").read()
    m = re.search(r"<title>(.*?)</title>", t, re.S | re.I)
    s = html.unescape(m.group(1)).strip() if m else os.path.basename(path)
    return re.sub(r"\s*[—·|]\s*(Dr\. Tommy Bright|SESD56|SESC02|SESD55|SESH58.*|MRes Stats Lab)\s*$", "", s)

def rel(src, dst):
    return quote(os.path.relpath(dst.split("#")[0], os.path.dirname(src) or ".")) + ("#" + dst.split("#")[1] if "#" in dst else "")

LABELS = {e[0]: e[1] for _, _, secs in GROUPS for _, entries in secs for e in entries}

def label(path):
    return LABELS.get(path) or title(path)

def nav_block(page, group, hub, sec, pages):
    i = pages.index(page)
    d = os.path.dirname(page)
    links = [("Home", "index.html"), ("Site map", "site-map.html"), (group, hub)]
    if d and os.path.exists(os.path.join(ROOT, d, "index.html")) and page != d + "/index.html" and "Coming Soon" not in title(d + "/index.html"):
        links.append((label(d + "/index.html"), d + "/index.html"))
    if i > 0: links.append(("← " + label(pages[i-1]), pages[i-1]))
    if i < len(pages) - 1: links.append((label(pages[i+1]) + " →", pages[i+1]))
    a = " · ".join(f'<a href="{html.escape(rel(page, h))}" style="color:inherit">{html.escape(t)}</a>' for t, h in links)
    return (f'{START}\n<nav id="site-nav-block" aria-label="Site navigation" style="font:14px/1.6 system-ui,sans-serif;'
            f'padding:14px 20px;margin-top:32px;border-top:1px solid #8884;text-align:center;opacity:.85">{a}</nav>\n{END}')

def inject(page, block):
    p = os.path.join(ROOT, page)
    t = open(p, encoding="utf-8").read()
    t = re.sub(re.escape(START) + r".*?" + re.escape(END) + r"\n?", "", t, flags=re.S)
    if re.search(r"</body>", t, re.I):
        t = re.sub(r"(</body>)", lambda m: block + "\n" + m.group(1), t, count=1, flags=re.I)
    else:
        t += "\n" + block + "\n"
    open(p, "w", encoding="utf-8").write(t)

DOWNLOADS = [("Matt Examples/UKSCA_TSA.pdf","UKSCA TSA (PDF)"),("Matt Examples/threshold analysis.docx","Threshold analysis (Word)"),
 ("Matt Examples/Copy_of_hrv_thresholds.ipynb","HRV thresholds (notebook)"),("Matt Examples/Testing.zip","Testing (zip)"),
 ("Matt Examples/README.md","HTML Gallery deployment guide"),("Matt Examples/supabase-setup.sql","Supabase setup (SQL)"),
 ("Matt Examples/test-stats.js","Stats test script (JS)"),("README.md","Repository README"),
 ("force-analyser/README.md","Force analyser README"),("video-analyser/README.md","Video analyser README"),
 ("mres-stats-lab/README.md","MRes Stats Lab README"),("mres-stats-lab/r/stage7-jasp-to-r.R","Stage 7: JASP to R"),
 ("mres-stats-lab/r/stage8-brms.R","Stage 8: brms"),("sesd55-quant-deck/README.md","SESD55 deck README"),
 ("sesh54-needs-analysis/README.md","SESH54 needs analysis README"),("pulse-lab/README.md","Pulse Lab README"),
 ("cases-physiology-deck/README.md","CASES physiology slides README")]

def main():
    DL = "".join(f'<li><a href="{quote(p)}">{html.escape(n)}</a></li>' for p, n in DOWNLOADS)
    seen, out = {}, []
    for group, hub, sections in GROUPS:
        head = f'<a href="{quote(hub, safe="/#")}">{html.escape(group)}</a>' if hub else html.escape(group)
        out.append(f"<section><h2>{head}</h2>")
        for sec, entries in sections:
            pages = [e[0] for e in entries]
            out.append("<ul>" if sec == group else f"<h3>{html.escape(sec)}</h3><ul>")
            for pg, label, *opt in entries:
                out.append(f'<li><a href="{quote(pg)}">{html.escape(label)}</a></li>')
                seen[pg] = 1
                if pg != "index.html" and (not opt or opt[0]):
                    inject(pg, nav_block(pg, group, hub or "site-map.html", sec, pages))
            out.append("</ul>")
        out.append("</section>")
    page = f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Site Map · Dr. Tommy Bright</title>
<style>:root{{color-scheme:light dark}}body{{font:16px/1.6 system-ui,sans-serif;max-width:900px;margin:0 auto;padding:24px 20px}}
h2{{margin-top:2em;border-bottom:2px solid #8886}}h3{{margin-bottom:.2em}}ul{{columns:2;margin-top:.2em}}@media(max-width:600px){{ul{{columns:1}}}}</style>
</head><body><p><a href="index.html">← Home</a></p><h1>Site map</h1>
<p>Every page, grouped by topic. Most pages also link back here at the bottom.</p>
{chr(10).join(out)}
<section><h2>Downloads &amp; resources</h2><ul>{DL}</ul></section>
</body></html>"""
    open(os.path.join(ROOT, "site-map.html"), "w", encoding="utf-8").write(page)
    # homepage link to the map
    p = os.path.join(ROOT, "index.html"); t = open(p, encoding="utf-8").read()
    t = re.sub(re.escape(START) + r".*?" + re.escape(END) + r"\n?", "", t, flags=re.S)
    blk = f'{START}\n<nav aria-label="Site map" style="font:14px/1.6 system-ui,sans-serif;padding:14px 20px;text-align:center"><a href="site-map.html" style="color:inherit">Site map: browse all biomechanics, physiology and research pages</a></nav>\n{END}'
    t = re.sub(r"(</body>)", lambda m: blk + "\n" + m.group(1), t, count=1, flags=re.I)
    open(p, "w", encoding="utf-8").write(t)
    missing = [f for f in os.popen(f"cd '{ROOT}' && git ls-files '*.html'").read().split("\n")
               if f and not f.startswith("Matt Examples") and f not in seen and f not in ("index.html","site-map.html")
               and f not in SKIP and f.replace('index.html', '') not in seen]
    print(f"linked {len(seen)} pages; unmapped: {missing}")

main()
