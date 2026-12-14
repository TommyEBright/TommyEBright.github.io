// Tab 2: the events table, with nudging one sample at a time and resetting to automatic.
import { A, $, esc, persist } from './state.js?v=2.11.0';
import { onsetText, weighText } from './analyse.js?v=2.11.0';
import { applyEvent } from './trace.js?v=2.11.0';

const HOW = {
  cmj: [
    ['Weighing', '@weigh.'],
    ['Start of movement', '@onset.'],
    ['Peak downward velocity', 'The most negative velocity before take-off. It is where force comes back up to bodyweight (net force = 0).'],
    ['Lowest point', 'Where velocity crosses zero after peak downward velocity: the end of braking and the start of propulsion.'],
    ['Take-off', 'The first sample below the contact threshold.'],
    ['Landing', 'The first sample back above the contact threshold.'],
    ['Lowest point after landing', 'Where velocity is back to zero after landing.']
  ],
  sj: [
    ['Weighing', '@weigh (in the squat, and before any dip).'],
    ['Start of push', '@onset. Any dip below bodyweight in the second before this is flagged as a possible countermovement.'],
    ['Take-off', 'The first sample below the contact threshold.'],
    ['Landing', 'The first sample back above the contact threshold.'],
    ['Lowest point after landing', 'Where velocity is back to zero after landing.']
  ],
  slj: [
    ['Weighing', '@weigh.'],
    ['Start of movement', '@onset.'],
    ['Peak downward velocity', 'The most negative vertical velocity before take-off (force back up to bodyweight).'],
    ['Lowest point', 'Where vertical velocity crosses zero: the end of braking and the start of propulsion.'],
    ['Take-off', 'The first sample below the contact threshold. The landing is off the plate, so there is no landing.'],
    ['Horizontal force', 'For each plate, Fx or Fy (whichever has the biggest impulse before take-off), signed so forwards is positive, less its value while standing still. Horizontal velocity is integrated from rest at the end of the still standing.']
  ],
  hop: [
    ['Weighing', '@weigh.'],
    ['Start of movement', '@onset (the countermovement of the first jump).'],
    ['Take-off of the first jump', 'The first sample below the contact threshold. The threshold comes from the flight of this jump.'],
    ['Hops', 'Every contact after the first jump that is followed by a flight. Contact time = take-off &minus; landing; flight time = next landing &minus; take-off. A burst of force in the air that never reaches half of bodyweight is the plate ringing, not a contact. The landing at the end is the finish, not a hop.']
  ],
  pushup: [
    ['Feet', 'A plate marked as the feet in Setup &rarr; Plates, or else the plate that stays loaded while the others drop to zero (the hands in the air). With a feet plate, hands + feet = the whole body&rsquo;s force. Without one, the feet are assumed to keep the force they carried in the plank, and the body mass must be typed in.'],
    ['Weighing', '@weigh, in the still plank.'],
    ['Start of movement', '@onset (on the whole-body force).'],
    ['Peak downward velocity', 'The most negative centre of mass velocity before the hands leave (whole-body force back up to body weight).'],
    ['Lowest point', 'Where velocity crosses zero: the end of the lowering and the start of the push.'],
    ['Take-off', 'The first sample where the force under the hands drops below the contact threshold (5 SD of the centre of the flight, Lake et al., 2018).'],
    ['Landing', 'The first sample where the force under the hands is back above the threshold.'],
    ['Lowest point after landing', 'Where velocity is back to zero after the hands land.']
  ],
  res: [
    ['Weighing', '@weigh. With dumbbells this is the participant plus the dumbbells (the system weight).'],
    ['Start of movement', '@onset.'],
    ['Lowest force', 'The lowest force during the drop. It is often a plateau near 0 N (close to free fall) lasting about 100 ms. RFD and time to peak force start where force leaves this level: the last sample within 20 N (or 2% of the system weight, if bigger) of the lowest force before the peak.'],
    ['Peak downward velocity', 'The most negative velocity: force is back up to the system weight, so braking starts.'],
    ['Peak braking force', 'The biggest force between the lowest force and the end of braking.'],
    ['End of braking', 'Where velocity is back to 5% of its peak. Velocity hovers a few cm/s either side of zero while holding still (small errors in the system weight add up), so an exact zero crossing can come long after the stop.'],
    ['Force settled', 'The first moment after braking when force stays within 5% of the system weight for 0.5 s.']
  ],
  dj: [
    ['Touchdown', 'The first sample above the contact threshold after the plate was empty.'],
    ['Lowest point', 'Where velocity crosses zero during the contact: the end of braking and the start of propulsion.'],
    ['Take-off', 'The first sample below the contact threshold after touchdown.'],
    ['Landing', 'The first sample back above the contact threshold.'],
    ['Weighing', 'The first still period after landing (up to 1 s). It gives bodyweight and, for backward integration, the moment velocity is zero.']
  ]
};
const KEYMAP = { onset: 'onset', takeoff: 'takeoff', landing: 'landing', touchdown: 'touchdown' };

export function renderEvents() {
  const el = $('evTab'); if (!el) return;
  const R = A.R;
  if (!R || !R.ok) { el.innerHTML = '<tr><td class="muted">No events yet.</td></tr>'; return; }
  const fs = A.D.fs, set = A.S.set;
  const rows = R.events.slice().sort((a, b) => a.i - b.i);
  let h = '<thead><tr><th>Event</th><th>Time (s)</th><th>Sample</th><th>Move</th><th>Set by</th></tr></thead><tbody>';
  rows.forEach((e) => {
    const manual = e.weigh ? !!set.weigh : (set.ev && set.ev[KEYMAP[e.key]] !== undefined && set.ev[KEYMAP[e.key]] !== null);
    h += '<tr class="' + (e.edit ? '' : 'derived') + '"><td><button class="btn small ghost" type="button" data-show="' + e.i + '" title="Show on the graph">&#8982;</button> ' + esc(e.name) + '</td><td class="num">' + A.D.t[e.i].toFixed(3) + '</td><td class="num">' + e.i + '</td><td class="nowrap">';
    if (e.edit) h += [-10, -1, 1, 10].map((d) => '<button class="btn small ghost" type="button" data-k="' + e.key + '" data-d="' + d + '">' + (d < 0 ? (d === -10 ? '&laquo;' : '&lsaquo;') : (d === 10 ? '&raquo;' : '&rsaquo;')) + '</button>').join('');
    else h += '<span class="muted small">from velocity</span>';
    h += '</td><td>' + (e.edit ? (manual ? 'You <button class="btn small ghost" type="button" data-auto="' + e.key + '">Automatic</button>' : 'Automatic') : 'Worked out') + '</td></tr>';
  });
  el.innerHTML = h + '</tbody>';
  el.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => {
    const k = b.getAttribute('data-k'), d = +b.getAttribute('data-d');
    const e = A.R.events.find((x) => x.key === k); if (!e) return;
    applyEvent(k, (e.i + (k === 'weighE' ? 1 : 0) + d) / fs - (k === 'weighE' ? 1 / fs : 0), true);
  }));
  el.querySelectorAll('[data-auto]').forEach((b) => b.addEventListener('click', () => {
    const k = b.getAttribute('data-auto');
    if (k === 'weighS' || k === 'weighE') set.weigh = null; else { set.ev = Object.assign({}, set.ev); delete set.ev[k]; }
    persist(); A.fn.refresh({ keepView: true });
  }));
  el.querySelectorAll('[data-show]').forEach((b) => b.addEventListener('click', () => {
    const i = +b.getAttribute('data-show'); A.cursor = i; A.pinned = true;
    const t = A.D.t[i]; if (t < A.view.x0 || t > A.view.x1) { const w = A.view.x1 - A.view.x0; A.fn.setView(t - w / 2, t + w / 2); }
    A.fn.cursorChanged(); document.getElementById('traceCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  $('evHow').innerHTML = HOW[R.jump].map(([a, b]) => '<li><strong>' + a + ':</strong> ' + b.replace('@weigh', weighText(A.S.set)).replace('@onset', (() => { const o = onsetText(A.S.set, R.jump); return o.charAt(0).toUpperCase() + o.slice(1); })()) + '</li>').join('');
}

export function initEvents() {
  $('evReset').addEventListener('click', () => { if (!A.S) return; A.S.set.ev = {}; A.S.set.weigh = null; persist(); A.fn.refresh({ keepView: true }); });
}
