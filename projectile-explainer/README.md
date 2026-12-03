# Release to Landing

How projectile motion works, picture first, for sport and exercise biomechanics students. The companion explainer to **Projectile Motion** (`../projectile-analyser/`), where students film and measure their own throws and jumps, in the same way that Force to Motion goes with Force Analysis.

Runs in the browser, works offline once loaded, nothing is uploaded.

## Steps
1. **Only gravity**: once released, only gravity acts (animated ball with its velocity and gravity arrows).
2. **Split the arrow**: release velocity as a right-angled triangle (speed and angle sliders; Pythagoras, SOH CAH TOA, Excel `ATAN2`).
3. **Forwards and upwards**: the ball every 0.1 s; forwards speed constant, upwards speed changes.
4. **The graphs**: position and velocity against time. Forwards position a straight line, height a curve, forwards velocity flat, upwards velocity a straight line with slope −9.81 m/s² that crosses zero at the top.
5. **Make the basket**: speed, angle and release height sliders on a free throw; entry angle, room for error, least-speed angle, and what +0.1 m/s or +1° is worth.
6. **For distance**: why 45° is only best when release and landing are level; the path and a distance-against-angle curve with the best angle (sin θ = v ÷ √(2v² + 2gh)); why speed matters most and real athletes release lower.
7. **Jumpers too**: a standing long jump; take-off velocity from a force platform as its forwards and upwards parts, the centre of mass path, and total distance = take-off + flight + landing distance (Hay, 1993), with typical adult values stated.
8. **From video to numbers**: clicked points with error, the least-squares fit, release values and the gravity check; then a link to Projectile Motion.

Each step has a figure, a few plain sentences, **Show me the maths** with worked numbers, and a quick check. Colours never change: forwards orange, upwards purple, the ball's direction blue, gravity red. Deep links: `index.html#6`.

## Files
`index.html`, `css/style.css` (Projectile Motion's stylesheet), `js/app.js` (page shell), `js/explain.js` (the steps), `js/maths.js` and `js/plot.js` (copies from Projectile Motion), `sw.js` (offline; bump `VERSION` after any change), `manifest.webmanifest`, `icons/`.

Created by Dr Tommy Bright, Senior Lecturer in Sports Biomechanics, Plymouth Marjon University.
