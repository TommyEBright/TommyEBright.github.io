// Homeostasis HQ. Three short rounds: diagnose, predict, race day.
// All the teaching content is in this first part. CON holds the hormones and cases, PRE holds the graphs.

const TOPIC = { glu: { n: 'Blood glucose', step: 10, s: 'Pancreas and blood glucose' }, wat: { n: 'Water and sodium', step: 9, s: 'Adrenals and stress' }, cal: { n: 'Calcium', step: 8, s: 'Thyroid and calcium' }, str: { n: 'Stress and exercise', step: 9, s: 'Adrenals and stress' }, gro: { n: 'Growth and metabolism', step: 12, s: 'Hormones and training' }, fb: { n: 'Feedback loops', step: 6, s: 'Feedback loops' } };
const HORM = {
  insulin: { n: 'Insulin', kind: 'pep', how: 'Insulin moves glucose out of the blood and into muscle and fat.' },
  glucagon: { n: 'Glucagon', kind: 'pep', how: 'Glucagon tells the liver to release glucose.' },
  cortisol: { n: 'Cortisol', kind: 'ster', how: 'Cortisol works over hours to release amino acids and fat as fuel.' },
  aldo: { n: 'Aldosterone', kind: 'ster', how: 'Aldosterone makes the kidneys keep sodium.' },
  adh: { n: 'ADH', kind: 'pep', how: 'ADH makes the kidneys keep water.' },
  gh: { n: 'Growth hormone', kind: 'pep', how: 'Growth hormone supports growth and repair over hours and days.' },
  pth: { n: 'PTH', kind: 'pep', how: 'PTH raises blood calcium.' },
  calci: { n: 'Calcitonin', kind: 'pep', how: 'Calcitonin lowers blood calcium.' },
  thy: { n: 'T3 and T4', kind: 'amine', how: 'T3 and T4 set the metabolic rate over days and weeks.' },
  adr: { n: 'Adrenaline', kind: 'amine', how: 'Adrenaline speeds up the heart and releases fuel within seconds.' },
  hold: { n: 'Release nothing', kind: null, how: 'Holding back lets a level settle by itself.' }
};
const GLAND = [
  { k: 'pan', n: 'Pancreas', o: 'pancreas', h: ['insulin', 'glucagon'], p: [232, 226] },
  { k: 'med', n: 'Adrenal medulla', o: 'adrenal', h: ['adr'], p: [228, 210] },
  { k: 'cor', n: 'Adrenal cortex', o: 'adrenal', h: ['cortisol', 'aldo'], p: [200, 210] },
  { k: 'pit', n: 'Pituitary', o: 'pituitary', h: ['adh', 'gh'], p: [222, 66] },
  { k: 'par', n: 'Parathyroids', o: 'para', h: ['pth'], p: [224, 120] },
  { k: 'thy', n: 'Thyroid', o: 'thyroid', h: ['calci', 'thy'], p: [206, 110] }
];
// what each hormone does to a dial if it is the wrong choice
const PUSH = { glu: { insulin: -16, glucagon: 16, cortisol: 6, adr: 7 }, wat: { adh: 14, aldo: 9 }, na: { aldo: 14, adh: -8 }, cal: { pth: 14, calci: -12 }, drv: { adr: 26 }, fuel: { insulin: -14, glucagon: 5, adr: 5 }, met: {}, rep: {} };
const DIAL = { glu: 'Blood glucose', wat: 'Body water', na: 'Body sodium', cal: 'Blood calcium', drv: 'Heart rate', fuel: 'Fuel supply', met: 'Metabolic rate', rep: 'Growth and repair' };

// Each case: [scene, title, signs]. r1 is used in round 1. race cases carry a stage (0 start, 1 course, 2 after) and the seconds before it costs the athlete.
// lv 1 is clear, lv 2 is harder. grp stops two cases that contradict each other appearing together.
const CON = {
  glucagon: { top: 'glu', dial: 'glu', v: 15, lv: 1, grp: 'g', r1: ['run', 'Two hours into a long run', ['Hands are shaky', 'Losing concentration', 'Last ate five hours ago']],
    race: [{ st: 1, sec: 24, t: 'The gel fell out of a pocket', s: ['Shaky, and losing focus', 'No food since the start'] }, { st: 2, sec: 34, t: 'Slept straight through dinner', s: ['Ten hours without food', 'The brain still needs fuel overnight'] }],
    why: 'Glucagon tells the liver to break down glycogen and release glucose, so the brain and muscles are fuelled.', hint: 'The fuel in the blood is running low. Look in the pancreas. One of its hormones makes the liver release more.',
    no: { insulin: 'Insulin would move even more glucose out of the blood. This athlete needs the opposite.', cortisol: 'Close. Cortisol helps make new glucose, but over hours. This needs a faster answer.', adr: 'Close. Adrenaline frees some glucose, but it also makes the body burn it faster. Find the hormone whose main job is to raise it.' } },
  insulin: { top: 'glu', dial: 'glu', v: 85, lv: 1, grp: 'g', r1: ['rest', 'An hour after a large pasta meal', ['Resting on the sofa', 'Glucose is arriving from the gut', 'Muscle and liver have room to store it']],
    race: [{ st: 0, sec: 34, t: 'A big race breakfast', s: ['Porridge, toast and juice an hour ago', 'Glucose is pouring in from the gut'] }, { st: 2, sec: 38, t: 'The recovery meal', s: ['Rice and fruit after the finish', 'Muscle glycogen stores need refilling'] }],
    why: 'Insulin moves GLUT4 to the muscle cell membrane, so glucose can leave the blood and be stored as glycogen.', hint: 'There is plenty of glucose in the blood and space to store it. Look in the pancreas for the storage hormone.',
    no: { glucagon: 'Glucagon would make the liver add more glucose. There is already plenty arriving from the gut.', cortisol: 'Cortisol releases stored fuel. This athlete needs to store it.', hold: 'Without a hormone to open the door, the glucose would stay in the blood.' } },
  adh: { top: 'wat', dial: 'wat', v: 15, lv: 1, grp: 'w', r1: ['hot', 'A hot Saturday race', ['Mouth is dry and thirst is building', 'Heavy sweat loss', 'Blood is becoming more concentrated']],
    race: [{ st: 0, sec: 36, t: 'A hot coach journey', s: ['Nothing to drink since last night', 'Urine is dark'] }, { st: 1, sec: 28, t: 'Missed the drinks station', s: ['Thirsty and sweating hard', 'Blood is becoming concentrated'] }],
    why: 'ADH makes the kidneys take back more water, so less is lost in urine. It cannot replace sweat, so the athlete still needs a drink.', hint: 'The body needs to hold on to water. The hormone is made in the hypothalamus and released from the pituitary.',
    no: { aldo: 'Close. Aldosterone saves sodium and works more slowly. Here the main problem is water.' } },
  aldo: { top: 'wat', dial: 'na', v: 17, lv: 2, grp: 'w', r1: ['hot', 'Three hours in, with white marks on the kit', ['Has lost a lot of salty sweat', 'Blood pressure is drifting down', 'Drinks replaced the water but not the sodium']],
    race: [{ st: 1, sec: 34, t: 'Crusted in salt', s: ['White salt marks on the kit', 'Sodium and blood volume are falling'] }, { st: 2, sec: 40, t: 'Hours of salty sweat', s: ['Finished with white marks on the kit', 'The kidneys need to save sodium'] }],
    why: 'Aldosterone makes the kidneys keep sodium, and water follows. This helps to protect blood volume and blood pressure.', hint: 'The clue is sodium, not just water. Look in the adrenal cortex, which makes the steroid hormones.',
    no: { adh: 'Close. ADH saves water without saving sodium, so the blood would become more diluted.', cortisol: 'Right gland. Cortisol mainly controls fuel. Its neighbour controls salt.' } },
  adr: { top: 'str', dial: 'drv', v: 17, lv: 1, grp: 'd', r1: ['gun', 'On the start line', ['Heart rate is still close to rest', 'Airways need to open up', 'The gun goes in ten seconds']],
    race: [{ st: 0, sec: 22, t: 'Ten seconds to the gun', s: ['Heart rate is still at rest', 'Muscles need fuel straight away'] }, { st: 1, sec: 20, t: 'A rival attacks', s: ['The pace suddenly jumps', 'The heart must respond within seconds'] }],
    why: 'Adrenaline acts within seconds. Heart rate rises, airways widen and stored fuel is released.', hint: 'Seconds matter. The inner part of the adrenal gland is controlled directly by nerves.',
    no: { cortisol: 'Close. Cortisol is also a stress hormone, but it is slow. This needs an answer in seconds.', thy: 'T3 and T4 raise metabolism, but over days and weeks. The race would be long finished.', glucagon: 'Glucagon helps with fuel, but it will not get the heart and lungs ready.' } },
  pth: { top: 'cal', dial: 'cal', v: 16, lv: 2, grp: 'c', r1: ['rest', 'Weeks of training on a poor diet', ['Tingling in the fingers', 'Small muscle twitches', 'Very little calcium in the diet']],
    race: [{ st: 1, sec: 34, t: 'Calcium is slipping', s: ['Blood calcium has dipped during hard work', 'Bone holds a large store'] }, { st: 2, sec: 36, t: 'Twitchy after the finish', s: ['Tingling fingers', 'Blood calcium is low'] }],
    why: 'PTH releases calcium from bone, helps the kidneys to keep it, and raises absorption from the gut through vitamin D.', hint: 'Nerves and muscles are twitchy because a mineral is low. Look at the four small glands behind the thyroid.',
    no: { calci: 'Calcitonin lowers blood calcium. This athlete needs it raised.', aldo: 'Aldosterone controls sodium. A different mineral is low here.' } },
  cortisol: { top: 'str', dial: 'fuel', v: 18, lv: 2, grp: 'g', r1: ['run', 'Day three of a stage race', ['Under stress for hours every day', 'Glycogen stores are low', 'Needs amino acids and fat released for fuel']],
    race: [{ st: 1, sec: 36, t: 'Hour four in the mountains', s: ['Hours of stress, and hours still to go', 'Needs amino acids and fat as fuel'] }],
    why: 'Cortisol releases amino acids and fat, and helps the liver to make new glucose. It works over hours, so it suits long stress.', hint: 'This is slow, long-lasting stress. Look in the adrenal cortex for a steroid hormone that controls fuel.',
    no: { glucagon: 'Close. Glucagon mainly acts on the liver. This athlete also needs amino acids released from protein.', adr: 'Close. Adrenaline suits seconds and minutes. This stress lasts for hours.', aldo: 'Right gland. Aldosterone controls salt. Its neighbour controls fuel.', gh: 'Close. Growth hormone helps to release fat, but it protects protein. This athlete also needs amino acids released.' } },
  gh: { top: 'gro', dial: 'rep', v: 18, lv: 2, grp: 'r', r1: ['sleep', 'The night after a heavy lifting session', ['Has just entered deep sleep', 'Muscle and bone are adapting', 'Tissue needs to grow and repair']],
    race: [{ st: 2, sec: 44, t: 'The first night of deep sleep', s: ['Muscle and bone need to recover', 'Fat can be used for fuel overnight'] }],
    why: 'Growth hormone supports tissue growth and repair, partly through IGF-1. Its largest pulse usually comes in early deep sleep.', hint: 'Deep sleep is the clue. The anterior pituitary releases this hormone in pulses.',
    no: { thy: 'Close. T3 and T4 support normal growth, but the clue here is deep sleep.', insulin: 'Close. Insulin helps to store nutrients after a meal. The clue here is deep sleep.', cortisol: 'Cortisol breaks protein down. This athlete is building tissue.' } },
  thy: { top: 'gro', dial: 'met', v: 16, lv: 2, grp: 't', r1: ['rest', 'A check-up after a long winter', ['Feels cold all the time', 'Tired for several weeks', 'Resting metabolic rate has fallen']],
    race: [{ st: 2, sec: 46, t: 'A month after the race', s: ['Always cold and tired', 'Metabolic rate has dropped'] }],
    why: 'T3 and T4 raise metabolic rate and heat production. They work over days and weeks, not minutes.', hint: 'The problem has lasted for weeks and involves metabolic rate. Look at the gland in the front of the neck.',
    no: { adr: 'Close. Adrenaline raises metabolism for minutes. This has lasted for weeks.', calci: 'Right gland. Calcitonin lowers calcium. Its other hormones set metabolic rate.', gh: 'Growth hormone supports repair. The clue here is a low metabolic rate.' } },
  hold: { top: 'fb', dial: 'wat', v: 50, lv: 2, grp: 'w', r1: ['rest', 'A quiet afternoon', ['Blood glucose is 5 mmol/L', 'Calcium and body water are normal', 'Heart rate is steady at rest']],
    race: [{ st: 0, sec: 34, v: 85, t: 'Nervous sipping', s: ['Two litres of water in an hour', 'Blood is becoming diluted'], why: 'ADH falls when the blood is diluted, so the kidneys let the extra water go. Releasing less is a form of control too.' }, { st: 1, sec: 28, v: 85, t: 'Water at every station', s: ['Drinking far more than they sweat', 'Blood is becoming diluted'], why: 'ADH should fall so the kidneys can let water go. The athlete also needs to stop drinking so much.' }, { st: 2, sec: 40, v: 70, grp: 'd', dial: 'drv', t: 'Cooling down in the shade', s: ['The race is over', 'Heart rate and breathing are settling'], why: 'The stress has passed, so adrenaline release falls. What is left clears within minutes.' }],
    why: 'Everything is in range. Negative feedback keeps hormone release low until something changes.', hint: 'Check each sign again. Does anything need to be raised, or is the body already dealing with it?',
    no: { adh: 'ADH makes the kidneys keep water. Look again at what the signs say about water.', aldo: 'Aldosterone makes the kidneys keep sodium and water. Look again at whether that is needed.', adr: 'Adrenaline would speed the heart up again. Look at which way things are heading.', insulin: 'Insulin would pull blood glucose down. Is there a reason to lower it?' } }
};

// Round 2 graphs. known is drawn first, opts[0] is always the right answer. Points are [x, y] on the axes given.
const PRE = [
  { k: 'meal', top: 'glu', t: 'Blood glucose after a meal', q: 'A healthy student eats a bowl of pasta at time zero, then rests. What happens next?', x: ['Minutes after eating', 0, 180, [0, 60, 120, 180]], y: ['mmol/L', 3, 12, [4, 6, 8, 10]], known: [[0, 5], [15, 5.9], [30, 7.2], [45, 7.6]],
    opts: [['It falls back towards where it started', [[60, 7.2], [90, 6.1], [120, 5.4], [150, 5.1], [180, 5]]], ['It keeps climbing', [[60, 8.2], [90, 9.2], [120, 10.1], [150, 10.8], [180, 11.3]]], ['It stays high and flat', [[60, 7.7], [90, 7.75], [120, 7.75], [150, 7.75], [180, 7.75]]]],
    why: 'The rise in glucose triggers insulin. Glucose moves into muscle, liver and fat, and insulin falls again as glucose settles. This is negative feedback.' },
  { k: 'ride', top: 'glu', t: 'A long ride without food', q: 'A trained cyclist rides hard for three hours and drinks only water. What happens to blood glucose in the last hour?', x: ['Hours of cycling', 0, 3, [0, 1, 2, 3]], y: ['mmol/L', 1, 8, [2, 4, 6]], known: [[0, 5], [0.5, 4.9], [1, 4.8], [1.5, 4.6], [1.9, 4.2]],
    opts: [['It falls', [[2.2, 3.7], [2.6, 3], [3, 2.5]]], ['It stays level', [[2.2, 4.2], [2.6, 4.2], [3, 4.2]]], ['It climbs', [[2.2, 4.6], [2.6, 5.5], [3, 6.3]]]],
    why: 'Glucagon keeps asking the liver for glucose, but liver glycogen runs low. A hormone can only release fuel that is there, so the rider needs carbohydrate.' },
  { k: 'ins', top: 'str', t: 'Insulin during steady exercise', q: 'A runner sets off at a steady pace without eating. What happens to insulin as the run goes on?', x: ['Minutes of running', 0, 60, [0, 20, 40, 60]], y: ['% of resting level', 0, 180, [50, 100, 150]], known: [[0, 100], [5, 94], [12, 82]],
    opts: [['It falls and stays low', [[20, 70], [35, 58], [60, 50]]], ['It climbs above rest', [[20, 88], [35, 118], [60, 150]]], ['It goes back to the resting level', [[20, 84], [35, 96], [60, 100]]]],
    why: 'Sympathetic nerves and adrenaline hold insulin back. Contracting muscle moves GLUT4 to its membrane without needing much insulin, so it can still take in glucose.' },
  { k: 'int', top: 'str', t: 'Adrenaline as the pace rises', q: 'An athlete runs faster and faster in a lab test. What does blood adrenaline do at high intensity?', x: ['% of maximal oxygen uptake', 20, 100, [20, 40, 60, 80, 100]], y: ['Adrenaline', 0, 10, []], known: [[20, 1], [35, 1.1], [50, 1.4], [58, 1.7]],
    opts: [['It rises steeply', [[70, 2.8], [80, 4.4], [90, 6.7], [100, 9.2]]], ['It keeps creeping up slowly', [[70, 2], [80, 2.3], [90, 2.6], [100, 2.9]]], ['It levels off, then drops', [[70, 1.8], [80, 1.6], [90, 1.2], [100, 0.8]]]],
    why: 'Above moderate intensity the sympathetic nervous system drives the adrenal medulla much harder. Heart rate and fuel release rise to match.' },
  { k: 'stop', top: 'str', t: 'After the sprint', q: 'A sprinter crosses the line and stops. What happens to adrenaline in the blood?', x: ['Minutes', 0, 30, [0, 10, 20, 30]], y: ['Adrenaline', 0, 10, []], known: [[0, 1], [1.5, 4], [3, 7.6], [4, 8]],
    opts: [['It falls within minutes', [[6, 5.2], [9, 2.8], [14, 1.5], [22, 1.1], [30, 1]]], ['It stays high for the whole half hour', [[6, 8], [9, 7.9], [14, 7.8], [22, 7.7], [30, 7.6]]], ['It drifts down very slowly', [[6, 7.7], [9, 7.3], [14, 6.6], [22, 5.6], [30, 4.7]]]],
    why: 'Adrenaline is cleared from the blood within minutes. Fast to start and fast to stop suits a short burst of stress.' },
  { k: 'water', top: 'wat', t: 'ADH after a litre of water', q: 'A rested, hydrated student drinks a litre of water at time zero. What happens to ADH?', x: ['Minutes after drinking', 0, 180, [0, 60, 120, 180]], y: ['% of starting level', 0, 180, [50, 100, 150]], known: [[0, 100], [8, 98], [15, 90]],
    opts: [['It drops, then recovers', [[30, 62], [50, 38], [80, 38], [120, 66], [180, 96]]], ['It climbs, then recovers', [[30, 104], [50, 138], [80, 148], [120, 122], [180, 102]]], ['It hardly changes', [[30, 88], [50, 89], [80, 90], [120, 91], [180, 91]]]],
    why: 'The water dilutes the blood, so less ADH is released and the kidneys let the extra water go. As the blood returns to normal, so does ADH.' },
  { k: 'lh', top: 'fb', t: 'The days around ovulation', q: 'Oestrogen has been high for two days. What does luteinising hormone (LH) do next?', x: ['Day of the cycle', 10, 18, [10, 12, 14, 16, 18]], y: ['LH', 0, 10, []], known: [[10, 1.2], [11, 1.3], [12, 1.6], [12.5, 2.2]],
    opts: [['It surges, then drops', [[13, 5.5], [13.5, 9], [14, 7], [14.6, 3.2], [15.5, 1.6], [18, 1.1]]], ['It stays low', [[13, 2.2], [14, 2], [15.5, 1.8], [18, 1.6]]], ['It rises a little and stays there', [[13, 2.9], [14, 3.8], [15.5, 4.2], [18, 4.3]]]],
    why: 'High oestrogen switches from holding LH back to driving it up. This is positive feedback. Ovulation follows, oestrogen falls and the loop ends.' },
  { k: 'cort', top: 'str', t: 'Cortisol across a normal day', q: 'This student slept from 11 pm to 7 am. What happens to cortisol during the day?', x: ['Time of day', 0, 24, [0, 6, 12, 18, 24], ['midnight', '6 am', 'noon', '6 pm', 'midnight']], y: ['Cortisol', 0, 10, []], known: [[0, 1], [2, 1.4], [4, 3.2], [6, 6.6], [7.5, 8.6]],
    opts: [['It falls through the day', [[9, 7.4], [12, 5], [16, 3.4], [20, 1.9], [24, 1]]], ['It stays high until bedtime', [[9, 8.8], [12, 8.7], [16, 8.5], [20, 8.2], [24, 6.8]]], ['It dips at noon and peaks in the evening', [[9, 6.9], [12, 3.4], [16, 5], [20, 8], [24, 8.8]]]],
    why: 'Cortisol follows a daily rhythm set by the brain. It peaks around waking and is lowest around midnight, so the time of a blood sample matters.' },
  { k: 'train', top: 'gro', t: 'Seven weeks of training', q: 'A beginner repeats the same hard five minute cycle test every week. What happens to the adrenaline response?', x: ['Weeks of training', 0, 7, [0, 1, 2, 3, 4, 5, 6, 7]], y: ['Adrenaline after the test', 0, 10, []], known: [[0, 6.6], [0.5, 6.3], [1, 5.6]],
    opts: [['It shrinks, then levels off', [[2, 3.6], [3, 2.4], [4, 2.2], [5.5, 2.1], [7, 2.1]]], ['It grows every week', [[2, 6.2], [3, 7.2], [4, 8], [5.5, 8.9], [7, 9.4]]], ['It goes back to where it started', [[2, 5.6], [3, 6.1], [4, 6.5], [5.5, 6.6], [7, 6.6]]]],
    why: 'The same work becomes less stressful. Most of the drop comes in the first three weeks of training.' },
  { k: 'calc', top: 'cal', t: 'Blood calcium dips', q: 'Blood calcium has just fallen a little below normal. What happens over the next few hours?', x: ['Hours', 0, 6, [0, 2, 4, 6]], y: ['mmol/L', 1.9, 2.9, [2, 2.2, 2.4, 2.6, 2.8]], known: [[0, 2.4], [0.5, 2.34], [1, 2.22], [1.4, 2.18]],
    opts: [['It returns to normal and settles', [[2, 2.22], [3, 2.32], [4.2, 2.39], [6, 2.4]]], ['It keeps falling', [[2, 2.12], [3, 2.05], [4.2, 1.99], [6, 1.95]]], ['It climbs well above normal', [[2, 2.3], [3, 2.52], [4.2, 2.7], [6, 2.82]]]],
    why: 'Low calcium triggers PTH, which releases calcium from bone and helps the kidneys to keep it. As calcium recovers, PTH falls again. This is negative feedback.' }
];
const ASK = {
  glu: 'Why does the same athlete need insulin after the finish but glucagon during the race?', wat: 'ADH and aldosterone both act on the kidneys. How would you tell which one an athlete needs?', cal: 'PTH protects blood calcium by using bone. What could that mean for an athlete who eats very little calcium?',
  str: 'Adrenaline and cortisol are both stress hormones. Why is it useful to have a fast one and a slow one?', gro: 'Which hormones change within seconds, and which take weeks? Why does that matter for training?', fb: 'When is releasing nothing the right decision? Give one example from the game and one of your own.'
};

// ---------- drawing helpers, shared with endocrine.js ----------
const $ = (id) => document.getElementById(id);
const C = { pep: '#0284c7', ster: '#c2410c', amine: '#7c3aed', good: '#15803d', bad: '#b91c1c', ink: '#0f172a', muted: '#64748b', brain: '#6366f1', nerve: '#f59e0b', sens: '#0284c7', mot: '#d97706', inter: '#7c3aed', fibre: '#fecaca', na: '#2563eb', k: '#0d9488', ca: '#9333ea', cl: '#65a30d', glu: '#16a34a', sel: '#2563eb' };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const seg = (t, a, b) => clamp((t - a) / (b - a));
function rr(x, X, Y, W, H, r, fill, stroke, lw) { x.beginPath(); x.roundRect(X, Y, W, H, r); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw || 1.5; x.stroke(); } }
function dot(x, X, Y, r, fill, halo) { if (halo) { x.beginPath(); x.arc(X, Y, r * 2.2, 0, 7); x.fillStyle = halo; x.fill(); } x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = fill; x.fill(); }
function font(x, o) { x.font = (o.w || 400) + ' ' + (o.size || 14) + 'px system-ui, -apple-system, "Segoe UI", sans-serif'; }
function txt(x, s, X, Y, o = {}) { font(x, o); x.fillStyle = o.col || C.ink; x.textAlign = o.align || 'left'; x.textBaseline = 'alphabetic'; x.fillText(s, X, Y); }
function line(x, pts, col, lw, dash) { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.strokeStyle = col; x.lineWidth = lw || 1.5; x.setLineDash(dash || []); x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(); x.setLineDash([]); }
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };
function brainShape(x, cx, cy, sc, fill, stroke) {
  x.beginPath(); x.ellipse(cx, cy, 100 * sc, 56 * sc, 0, 0, 7); x.fillStyle = fill; x.fill(); x.strokeStyle = stroke; x.lineWidth = 2; x.stroke();
  [[-70, -20, -40, -40, -10, -18], [10, -42, 35, -20, 65, -35], [-60, 25, -20, 5, 10, 28], [25, 30, 50, 10, 75, 20]].forEach((c) => { x.beginPath(); x.moveTo(cx + c[0] * sc, cy + c[1] * sc); x.quadraticCurveTo(cx + c[2] * sc, cy + c[3] * sc, cx + c[4] * sc, cy + c[5] * sc); x.strokeStyle = hexA(stroke, 0.35); x.lineWidth = 2; x.stroke(); });
}
const HC = { pep: C.pep, ster: C.ster, amine: C.amine };
function horm(x, kind, X, Y, r, col) {
  const c = col || HC[kind]; r = r || 8; x.beginPath();
  if (kind === 'ster') { for (let i = 0; i < 6; i++) x.lineTo(X + r * 1.1 * Math.cos(i * Math.PI / 3), Y + r * 1.1 * Math.sin(i * Math.PI / 3)); x.closePath(); }
  else if (kind === 'amine') { x.moveTo(X, Y - r * 1.15); x.lineTo(X + r * 1.1, Y + r * 0.85); x.lineTo(X - r * 1.1, Y + r * 0.85); x.closePath(); }
  else x.arc(X, Y, r, 0, 7);
  x.fillStyle = c; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.stroke();
}
const shape = (x, d, fill, stroke, lw) => { const p = new Path2D(d); if (fill) { x.fillStyle = fill; x.fill(p); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw || 2; x.stroke(p); } };
// Simple organ pictures, each drawn about 80 px wide around (0, 0).
const ORG = {
  heart: (x) => shape(x, 'M0,30 C-60,-8 -30,-52 0,-22 C30,-52 60,-8 0,30 Z', '#e11d48', '#9f1239'),
  liver: (x) => shape(x, 'M-44,-6 C-46,-30 -10,-30 10,-26 C30,-24 48,-20 46,-8 C40,4 14,6 0,14 C-14,26 -40,26 -44,-6 Z', '#b45309', '#78350f'),
  kidney: (x) => { shape(x, 'M-22,-28 C6,-34 6,34 -22,28 C-34,26 -30,12 -28,0 C-30,-12 -34,-26 -22,-28 Z', '#b91c1c', '#7f1d1d'); shape(x, 'M22,-28 C-6,-34 -6,34 22,28 C34,26 30,12 28,0 C30,-12 34,-26 22,-28 Z', '#b91c1c', '#7f1d1d'); },
  adrenal: (x) => { ORG.kidney(x); shape(x, 'M-30,-24 Q-18,-50 -2,-24 Q-16,-34 -30,-24 Z', '#fbbf24', '#b45309'); shape(x, 'M30,-24 Q18,-50 2,-24 Q16,-34 30,-24 Z', '#fbbf24', '#b45309'); },
  bone: (x) => { shape(x, 'M-30,-8 L30,-8 A10,10 0 1 1 40,0 A10,10 0 1 1 30,8 L-30,8 A10,10 0 1 1 -40,0 A10,10 0 1 1 -30,-8 Z', '#fafaf9', '#a8a29e'); },
  muscle: (x) => { shape(x, 'M-48,0 C-26,-24 26,-24 48,0 C26,24 -26,24 -48,0 Z', '#fca5a5', '#dc2626'); for (let i = -2; i <= 2; i++) line(x, [[i * 13, -14], [i * 13, 14]], 'rgba(185,28,28,.3)', 1.5); },
  pancreas: (x) => shape(x, 'M-42,4 C-44,-14 -24,-16 -12,-8 C6,-4 22,-18 44,-14 C46,-6 26,2 10,8 C-6,16 -20,22 -30,20 C-40,18 -42,12 -42,4 Z', '#fbbf24', '#b45309'),
  thyroid: (x) => shape(x, 'M-6,-2 C-10,-30 -34,-32 -32,-4 C-32,18 -18,28 -8,12 L8,12 C18,28 32,18 32,-4 C34,-32 10,-30 6,-2 Z', '#f87171', '#b91c1c'),
  para: (x) => { x.globalAlpha *= 0.45; ORG.thyroid(x); x.globalAlpha /= 0.45; [[-20, -14], [20, -14], [-20, 8], [20, 8]].forEach(([a, b]) => { dot(x, a, b, 5.5, '#15803d'); }); },
  brain: (x) => brainShape(x, 0, 0, 0.42, '#e0e7ff', C.brain),
  pituitary: (x) => { line(x, [[0, -30], [0, -8]], '#6366f1', 7); x.beginPath(); x.ellipse(-9, 8, 17, 16, 0, 0, 7); x.fillStyle = '#a78bfa'; x.fill(); x.beginPath(); x.ellipse(13, 8, 11, 14, 0, 0, 7); x.fillStyle = '#c4b5fd'; x.fill(); },
  ovary: (x) => [-24, 24].forEach((a) => { x.beginPath(); x.ellipse(a, 0, 17, 12, 0, 0, 7); x.fillStyle = '#f9a8d4'; x.fill(); x.strokeStyle = '#be185d'; x.lineWidth = 2; x.stroke(); dot(x, a - 4, -2, 3.5, '#be185d'); dot(x, a + 6, 3, 2.5, '#be185d'); }),
  testis: (x) => [-14, 14].forEach((a) => { x.beginPath(); x.ellipse(a, 0, 11, 15, 0, 0, 7); x.fillStyle = '#bae6fd'; x.fill(); x.strokeStyle = '#0369a1'; x.lineWidth = 2; x.stroke(); }),
  uterus: (x) => shape(x, 'M-30,-22 C-12,-34 12,-34 30,-22 C24,0 12,10 8,30 L-8,30 C-12,10 -24,0 -30,-22 Z', '#f9a8d4', '#be185d'),
  gut: (x) => { const p = []; for (let i = 0; i <= 40; i++) p.push([-38 + i * 1.9, 14 * Math.sin(i / 3)]); line(x, p, '#b45309', 13); line(x, p, '#fbbf24', 9); },
  fat: (x) => [[-18, 6], [16, 8], [0, -14]].forEach(([a, b]) => { dot(x, a, b, 17, '#fde68a'); x.strokeStyle = '#d97706'; x.lineWidth = 1.5; x.stroke(); }),
  cells: (x) => [[-26, -8], [0, 8], [26, -10], [-12, 20], [18, 20]].forEach(([a, b]) => { x.beginPath(); x.ellipse(a, b, 15, 10, 0, 0, 7); x.fillStyle = '#ef4444'; x.fill(); x.beginPath(); x.ellipse(a, b, 7, 4, 0, 0, 7); x.fillStyle = '#b91c1c'; x.fill(); })
};
function organ(x, k, X, Y, s, dim) { x.save(); x.translate(X, Y); x.scale(s || 1, s || 1); if (dim) x.globalAlpha = dim; ORG[k](x); x.restore(); }
// ---------- game state ----------
const R1N = 4, R2N = 4, STAGE = [['At the start', 2], ['Out on the course', 3], ['After the race', 3]], SITE = 'https://tommyebright.github.io/endocrine-explainer/';
let G = null, mode = 'home', gland = 'pan', open_ = [], sel = 0, clock = 0, dist = 0, lead = 0, fx = [], lastT = null, paused = false, sound = false, calm = 0, scene = 'run', shown = 80, pre = null, after_ = null;
const seen = {}, see = (k) => (seen[k] = (seen[k] || 0) + 1), still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fresh = (a, f) => shuffle(a).sort((p, q) => (seen[f(p)] || 0) - (seen[f(q)] || 0));
const glandOf = (h) => GLAND.find((g) => g.h.includes(h));

function newGame(duel) {
  const keys = Object.keys(CON), lv = (n) => fresh(keys.filter((k) => CON[k].lv === n), (k) => 'c' + k).slice(0, R1N / 2);
  G = { duel, timed: !$('calmclock').checked, who: 0, pts: [0, 0], cond: 75, log: [], missed: new Set(), weak: new Set(), r1: lv(1).concat(lv(2)), r: 1, i: 0, place: null };
  shown = 75; lead = 0; hudSet(); intro(1);
}
// Round 3 is planned after rounds 1 and 2, so anything missed comes back in a new situation.
function planRace() {
  let best = null, top = -Infinity;
  for (let n = 0; n < 500; n++) {
    const used = new Set(), out = []; let sc = Math.random();
    STAGE.forEach(([, count], st) => { const grp = new Set(), row = []; shuffle(Object.keys(CON)).forEach((c) => CON[c].race.forEach((v) => { const g = v.grp || CON[c].grp; if (v.st === st && row.length < count && !used.has(c) && !grp.has(g)) { used.add(c); grp.add(g); row.push({ c, v }); sc += (G.missed.has(c) ? 100 : 0) + (G.r1.includes(c) ? 0 : 8) + (G.weak.has(CON[c].top) ? 4 : 0) - 2 * (seen['v' + v.t] || 0); } })); out.push(row); });
    if (out.every((r, st) => r.length === STAGE[st][1]) && sc > top) { top = sc; best = out; }
  }
  return best;
}
function planPredict() { const out = [], p = fresh(PRE, (q) => 'p' + q.k); G.weak.forEach((t) => { const q = p.find((a) => a.top === t && !out.includes(a)); if (q && out.length < 2) out.push(q); }); p.forEach((q) => { if (out.length < R2N && !out.includes(q) && out.filter((a) => a.top === q.top).length < 1) out.push(q); }); p.forEach((q) => { if (out.length < R2N && !out.includes(q)) out.push(q); }); return shuffle(out); }

// ---------- sound (off until it is switched on) ----------
let AC = null;
function beep(seq) { if (!sound) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); let t = AC.currentTime; seq.forEach(([f, d]) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02); t += d * 0.8; }); } catch (e) { sound = false; } }

// ---------- screens ----------
const show = (id) => ['home', 'play', 'report'].forEach((k) => ($(k).hidden = k !== id));
const over = (h) => { $('ov').innerHTML = h ? '<div class="pn" role="dialog" aria-modal="true">' + h + '</div>' : ''; $('ov').hidden = !h; const b = $('ov').querySelector('button'); if (b) b.focus(); };
const bump = (n) => { G.cond = clamp(G.cond + n, 10, 100); hudSet(); };
function hudSet() {
  $('cond').style.width = G.cond + '%'; $('cond').className = G.cond >= 70 ? '' : G.cond >= 45 ? 'mid' : 'low'; $('condn').textContent = Math.round(G.cond);
  $('score').innerHTML = G.duel ? [0, 1].map((w) => '<span class="pl' + (w === G.who && mode !== 'intro' ? ' on' : '') + '">Player ' + (w + 1) + ' <b>' + G.pts[w] + '</b></span>').join('') : '<span class="pl">Points <b>' + G.pts[0] + '</b></span>';
}
const turnLine = () => (G.duel ? '<p class="turn">Player ' + (G.who + 1) + ', your turn</p>' : '');
const nextTurn = () => { if (G.duel) G.who = 1 - G.who; };
const INTRO = [null,
  ['Round 1', 'Diagnose', 'Read the signs. Pick a gland, then release the hormone the body needs. A wrong choice costs the athlete some condition, but you get another go.', 'Start round 1'],
  ['Round 2', 'Predict', 'Each graph stops partway. Work out what the hormones will do, then choose the line that comes next.', 'Start round 2'],
  ['Round 3', 'Race day', 'Now there is more than one problem at a time. Click a problem to choose it, and deal with the most urgent one first.', 'Start the race']];
function intro(r) {
  G.r = r; G.i = 0; mode = 'intro'; open_ = []; scene = r === 3 ? 'gun' : 'run'; show('play'); $('ctl').hidden = true; $('rname').textContent = INTRO[r][0]; $('dots').innerHTML = ''; hudSet(); const c = Math.round(G.cond);
  let extra = r === 1 ? '' : r === 2 ? '<p class="mut">Your athlete has a condition of ' + c + ' out of 100.</p>' : '<p class="mut">' + (c >= 80 ? 'Your good decisions mean the athlete starts in great shape, with a condition of ' : c >= 55 ? 'The athlete starts a little tired, with a condition of ' : 'The athlete starts worn out and will need careful decisions, with a condition of ') + c + ' out of 100.' + (G.missed.size ? ' Watch out for problems you found hard earlier.' : '') + '</p>';
  if (G.duel && r === 1) extra += '<p class="mut">You share one athlete and take turns to make decisions. The most points wins.</p>';
  $('stage').innerHTML = '<div class="intro"><p class="rn">' + INTRO[r][0] + '</p><h2>' + INTRO[r][1] + '</h2><p>' + INTRO[r][2] + '</p>' + extra + '<button type="button" class="go" id="begin">' + INTRO[r][3] + '</button></div>';
  $('begin').onclick = () => { if (r === 1) nextCase(); else if (r === 2) { G.pre = planPredict(); nextGraph(); } else { G.race = planRace(); nextStage(); } }; $('begin').focus({ preventScroll: true });
}
const dots = (n, i) => ($('dots').innerHTML = Array.from({ length: n }, (_, k) => '<i class="' + (k < i ? 'd' : k === i ? 'c' : '') + '"></i>').join(''));

// ---------- rounds 1 and 3: problems to solve ----------
const mk = (c, r, t, s, v) => ({ c, r, t, s, sec: v ? v.sec : 40, dial: (v && v.dial) || CON[c].dial, v: (v && v.v) || CON[c].v, from: (v && v.v) || CON[c].v, why: (v && v.why) || CON[c].why, u: 0, lost: 0, tries: 0, tried: [], hint: false, done: false, fb: '', kind: '', rev: false });
const topUp = () => window.scrollTo(0, 0);
function nextCase() {
  topUp();   if (G.i >= R1N) return intro(2); const c = G.r1[G.i], [sc, t, s] = CON[c].r1; see('c' + c); dots(R1N, G.i); mode = 'treat'; scene = sc; open_ = [mk(c, 1, t, s)]; sel = 0; calm = 3; gland = null; $('ctl').hidden = false; paint(); hudSet();
}
function nextStage() {
  topUp();   if (G.i >= 3) return report(); const st = G.i; dots(3, st); mode = 'treat'; scene = ['gun', 'race', 'after'][st]; open_ = G.race[st].map(({ c, v }) => { see('v' + v.t); return mk(c, 3, v.t, v.s, v); }); sel = 0; calm = 6; gland = null; $('ctl').hidden = false; paint(); hudSet();
}
const notes = (a) => (a.fb ? '<p class="fb ' + a.kind + '">' + a.fb + '</p>' : '') + (a.hint && !a.done ? '<p class="fb hi"><strong>Hint.</strong> ' + CON[a.c].hint + '</p>' : '');
function cardHtml(a, i) {
  const one = open_.length === 1, st = a.done ? ' done' : i === sel ? ' on' : '';
  return '<article class="al' + st + (a.kind === 'no' && !a.done ? ' bad' : '') + '" data-a="' + i + '">' + '<header>' + (one ? '<h3>' + a.t + '</h3>' : '<h3><button type="button" class="pk" aria-pressed="' + (i === sel && !a.done) + '"' + (a.done ? ' disabled' : '') + '>' + a.t + '</button></h3>') + (!a.done && !a.hint && (one || i === sel) ? '<button type="button" class="hb1" data-hint="' + i + '">Give me a hint</button>' : '') + '</header>'
    + (G.timed && !a.done ? '<div class="ur" title="How urgent this is"><b id="ur' + i + '"></b></div>' : '')
    + '<div class="ab">' + (a.rev ? '<canvas id="dl' + i + '" role="img" aria-label="' + DIAL[a.dial] + (a.done ? ' is back in the green' : ' is out of the green') + '"></canvas>' : '') + (a.done && !one ? '' : '<ul>' + a.s.map((q) => '<li>' + q + '</li>').join('') + '</ul>') + '</div>'
    + (one || a.done ? notes(a) : '')
    + '</article>';
}
function paint() {
  const all = open_.every((a) => a.done), last = G.r === 1 ? G.i === R1N - 1 : G.i === 2;
  $('stage').innerHTML = '<div class="sr1">' + (G.r === 3 ? '<h2 class="sh">' + STAGE[G.i][0] + '</h2>' : '') + (all ? '' : turnLine()) + '</div>' + '<div class="als" data-n="' + open_.length + '">' + open_.map(cardHtml).join('') + '</div>' + (open_.length > 1 && !all ? notes(open_[sel]) : '')
    + (all ? '<p class="nx"><button type="button" class="go" id="next">' + (G.r === 1 ? (last ? 'On to round 2' : 'Next athlete') : last ? 'See how you did' : G.i === 0 ? 'Start running' : 'Cross the finish line') + '</button></p>' : '');
  $('stage').querySelectorAll('[data-a]').forEach((e) => (e.onclick = (ev) => { if (ev.target.closest('[data-hint]')) return; const i = +e.dataset.a; if (!open_[i].done && i !== sel) { sel = i; gland = null; paint(); const b = $('stage').querySelector('[data-a="' + i + '"] .pk'); if (b) b.focus({ preventScroll: true }); } }));
  $('stage').querySelectorAll('[data-hint]').forEach((e) => (e.onclick = () => { open_[+e.dataset.hint].hint = true; paint(); }));
  const n = $('next'); if (n) { n.onclick = () => { if (G.r === 3 && G.i === 1) G.place = placeOf(G.cond); G.i++; G.r === 1 ? nextCase() : nextStage(); }; n.focus({ preventScroll: true }); }
  paintCtl(all);
}
const placeOf = (c) => (c >= 92 ? 1 : c >= 82 ? 2 : c >= 72 ? 3 : Math.min(12, 4 + Math.floor((72 - c) / 7)));
function paintCtl(all) {
  const a = open_[sel]; $('ctl').classList.toggle('off', !!all); const help = !all && a && a.hint ? (a.c === 'hold' ? 'hold' : glandOf(a.c).k) : '';
  $('glands').innerHTML = GLAND.map((g) => '<button type="button" class="gl' + (g.k === gland ? ' on' : '') + (help === g.k && gland !== g.k ? ' glow' : '') + '" data-g="' + g.k + '" aria-pressed="' + (g.k === gland) + '"' + (all ? ' disabled' : '') + '><canvas id="gc-' + g.k + '" aria-hidden="true"></canvas>' + g.n + '</button>').join('') + '<button type="button" class="gl hold' + (help === 'hold' ? ' glow' : '') + '" data-h="hold"' + (all || (a && a.tried.includes('hold')) ? ' disabled' : '') + '>Release nothing and let the level settle</button>';
  GLAND.forEach((g) => { const c = fit($('gc-' + g.k)); if (c) organ(c.x, g.o, c.W / 2, c.H / 2 + 1, Math.min(c.W / 92, c.H / 70)); });
  const g = GLAND.find((q) => q.k === gland);
  $('horms').innerHTML = all ? '' : g ? '<h3>' + g.n + ' can release</h3>' + g.h.map((h) => '<button type="button" class="hm" data-h="' + h + '"' + (a.tried.includes(h) ? ' disabled' : '') + '><canvas id="hc-' + h + '" aria-hidden="true"></canvas><strong>' + HORM[h].n + '</strong><span>' + (a.tried.includes(h) ? 'Already tried' : 'Release') + '</span></button>').join('') : '<p class="pick">Pick a gland to see its hormones.</p>';
  if (g && !all) g.h.forEach((h) => { const c = fit($('hc-' + h)); if (c) horm(c.x, HORM[h].kind, c.W / 2, c.H / 2, 8); });
  document.querySelectorAll('#ctl [data-g]').forEach((b) => (b.onclick = () => { gland = b.dataset.g; paintCtl(false); const f = $('glands').querySelector('[data-g="' + gland + '"]'); f.focus({ preventScroll: true }); }));
  document.querySelectorAll('#ctl [data-h]').forEach((b) => (b.onclick = () => release(b.dataset.h)));
}
function release(h) {
  if (mode !== 'treat') return; let a = open_[sel]; if (!a || a.done) return;
  if (h !== a.c && h !== 'hold') { const o = open_.findIndex((q) => !q.done && q.c === h); if (o >= 0) { sel = o; a = open_[o]; } }   // it fixes another open problem, so give the credit there
  const ok = h === a.c, who = G.who; a.rev = true; if (!a.first) a.first = h;
  if (h !== 'hold') fly(h, sel);
  if (ok) {
    const clean = a.tries === 0 && !a.hint, n = clean ? 100 : a.tries <= 1 ? 50 : 20; a.done = true; a.kind = 'ok'; a.fb = '<strong>' + (h === 'hold' ? 'Good call.' : HORM[h].n + ' is right.') + '</strong> ' + a.why + ' <em>+' + n + '</em>';
    G.pts[who] += n; bump(clean ? 3 : 0); beep(clean ? [[523, 0.09], [659, 0.09], [784, 0.16]] : [[523, 0.1], [659, 0.14]]);
    G.log.push({ r: a.r, c: a.c, top: CON[a.c].top, t: a.t, first: a.first, clean, hint: a.hint, tries: a.tries, who }); if (!clean) { G.missed.add(a.c); G.weak.add(CON[a.c].top); }
    sel = open_.findIndex((q) => !q.done); if (sel < 0) sel = 0; gland = null; nextTurn(); hudSet(); calm = 5;
  } else {
    const w = CON[a.c].no[h] || HORM[h].how + (h === 'hold' ? ' This athlete needs the body to act.' : ' That does not match these signs.'), close = /^Close/.test(w); a.tries++; a.tried.push(h); a.kind = 'no'; a.fb = (close || /^Right gland/.test(w) ? '' : '<strong>Not this one.</strong> ') + w; a.v = clamp(a.v + ((PUSH[a.dial] || {})[h] || 0), 4, 96);
    if (a.tries >= 2) a.hint = true; bump(close ? -4 : -8); beep([[240, 0.12], [190, 0.16]]); calm = 5;
  }
  $('say').textContent = a.fb.replace(/<[^>]+>/g, ''); paint();
}
function fly(h, i) { const A = bodyPoint(glandOf(h).k); requestAnimationFrame(() => { const e = $('dl' + i) || $('stage'), b = e.getBoundingClientRect(); for (let k = 0; k < 9; k++) fx.push({ a: A, b: [b.left + b.width / 2 + (k % 3 - 1) * 10, b.top + b.height / 2], o: (k % 2 ? 1 : -1) * (14 + k * 5), t: 0, w: k * 0.05, d: 0.65, k: HORM[h].kind }); }); }

// ---------- round 2: graphs ----------
const LC = ['#7dd3fc', '#fdba74', '#c4b5fd'], AB = ['A', 'B', 'C'];
function nextGraph() {
  topUp();   if (G.i >= R2N) return intro(3); const p = G.pre[G.i]; see('p' + p.k); dots(R2N, G.i); mode = 'predict'; scene = 'run'; $('ctl').hidden = true; pre = { p, o: shuffle([0, 1, 2]), pick: null, u: 0 };
  $('stage').innerHTML = turnLine() + '<div class="pr"><div><h3>' + p.t + '</h3><canvas id="gp" role="img" aria-label="Line graph. ' + p.y[0] + ' against ' + p.x[0].toLowerCase() + '. Three possible lines continue from the last point."></canvas></div><div class="po"><p class="q">' + p.q + '</p>' + pre.o.map((k, i) => '<button type="button" class="op" data-o="' + i + '" style="--c:' + LC[i] + '"><b>' + AB[i] + '</b><span>' + p.opts[k][0] + '</span></button>').join('') + '<div id="pw"></div></div></div>';
  $('stage').querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => predict(+b.dataset.o))); hudSet(); drawGraph();
}
function predict(i) {
  if (mode !== 'predict' || pre.pick !== null) return; const p = pre.p, ok = pre.o[i] === 0, at = pre.o.indexOf(0); pre.pick = i;
  if (ok) { G.pts[G.who] += 100; bump(3); beep([[523, 0.09], [659, 0.09], [784, 0.16]]); } else { bump(-8); G.weak.add(p.top); beep([[240, 0.12], [190, 0.16]]); }
  G.log.push({ r: 2, top: p.top, t: p.t, clean: ok, pick: p.opts[pre.o[i]][0], right: p.opts[0][0], who: G.who });
  $('stage').querySelectorAll('[data-o]').forEach((b, k) => { b.disabled = true; b.classList.add(k === at ? 'yes' : k === i ? 'nope' : 'dim'); });
  const last = G.i === R2N - 1, h = '<p class="fb ' + (ok ? 'ok' : 'no') + '"><strong>' + (ok ? 'Yes.' : 'It was ' + AB[at] + '.') + '</strong> ' + p.why + (ok ? ' <em>+100</em>' : '') + '</p>'; $('pw').innerHTML = h + '<button type="button" class="go" id="next">' + (last ? 'On to race day' : 'Next graph') + '</button>';
  $('say').textContent = h.replace(/<[^>]+>/g, ''); $('next').onclick = () => { nextTurn(); G.i++; nextGraph(); }; $('next').focus({ preventScroll: true }); $('next').scrollIntoView({ block: 'nearest' }); hudSet();
}
// smooth curve that never overshoots the points (monotone cubic)
function curve(P) {
  const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0])); m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return (x) => { let i = 0; while (i < n - 2 && x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = clamp((x - P[i][0]) / h), a = t * t * (3 - 2 * t), b = t * (1 - t) * (1 - t), c = t * t * (t - 1); return P[i][1] * (1 - a) + P[i + 1][1] * a + h * (m[i] * b + m[i + 1] * c); };
}
function drawGraph() {
  const cv = $('gp'), c = cv && fit(cv); if (!c) return; const { x, W, H } = c, p = pre.p, L = 46, R = W - 34, T = 26, B = H - 42, [xn, x0, x1, xt, xl] = p.x, [yn, y0, y1, yt] = p.y, X = (v) => L + (v - x0) / (x1 - x0) * (R - L), Y = (v) => B - (v - y0) / (y1 - y0) * (B - T), mut = '#a9b6ca';
  yt.forEach((v) => { line(x, [[L, Y(v)], [R, Y(v)]], '#26344f', 1); txt(x, String(v), L - 7, Y(v) + 4, { size: 12.5, col: mut, align: 'right' }); }); line(x, [[L, T], [L, B], [R, B]], '#52637f', 2); if (!yt.length) { txt(x, 'high', L - 7, T + 8, { size: 12.5, col: mut, align: 'right' }); txt(x, 'low', L - 7, B, { size: 12.5, col: mut, align: 'right' }); }
  xt.forEach((v, i) => txt(x, xl ? xl[i] : String(v), X(v), B + 17, { size: 12.5, col: mut, align: xl && i === xt.length - 1 ? 'right' : xl && !i ? 'left' : 'center' })); txt(x, xn, (L + R) / 2, H - 6, { size: 13, w: 600, col: '#d5deea', align: 'center' }); txt(x, yn, 4, 15, { size: 13, w: 600, col: '#d5deea' });
  const K = p.known, e = K[K.length - 1], ex = X(e[0]); x.fillStyle = 'rgba(148,163,184,.08)'; x.fillRect(ex, T, R - ex, B - T);
  const path = (P, a, b, col, lw, dash) => { const f = curve(P), q = []; for (let i = 0; i <= 60; i++) { const v = a + (b - a) * i / 60; q.push([X(v), Y(f(v))]); } line(x, q, col, lw, dash); return q[60]; };
  const at = pre.o.indexOf(0), ends = []; pre.o.forEach((k, i) => { const P = K.concat(p.opts[k][1]), f = curve(P), gone = pre.pick !== null && i !== pre.pick && i !== at; if (pre.pick !== null) x.globalAlpha = gone ? 0.18 : i === at ? 0.45 : 0.7; path(P, e[0], x1, LC[i], 3, [8, 7]); ends.push([i, Y(f(x1)), x.globalAlpha]); x.globalAlpha = 1; });
  ends.sort((a, b) => a[1] - b[1]); for (let i = 1; i < 3; i++) if (ends[i][1] - ends[i - 1][1] < 22) ends[i][1] = ends[i - 1][1] + 22; const ov = ends[2][1] - (B + 2); if (ov > 0) for (let i = 2, lim = B + 2; i >= 0; i--) { ends[i][1] = Math.min(ends[i][1], lim); lim = ends[i][1] - 22; } ends.forEach(([i, y, a]) => { x.globalAlpha = a; txt(x, AB[i], R + 9, y + 6, { size: 18, w: 800, col: LC[i] }); x.globalAlpha = 1; });
  path(K, K[0][0], e[0], '#fde047', 4); let z = [ex, Y(e[1])]; if (pre.pick !== null) z = path(K.concat(p.opts[0][1]), e[0], e[0] + (x1 - e[0]) * ease(pre.u), '#fde047', 4.5); dot(x, z[0], z[1], 6, '#fde047', 'rgba(253,224,71,.25)');
}

// ---------- the report ----------
const gone = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
function report() {
  mode = 'report'; fx = []; $('ctl').hidden = true; show('report'); window.scrollTo(0, 0); const L = G.log, clean = L.filter((l) => l.clean).length, ord = (n) => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'), [a, b] = G.pts;
  beep([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.35]]);
  const rows = Object.keys(TOPIC).map((k) => { const q = L.filter((l) => l.top === k), c = q.filter((l) => l.clean).length; return { k, n: q.length, c, part: q.length ? c / q.length : 2, lastOk: q.length ? q[q.length - 1].clean : false }; }).filter((r) => r.n), st = (r) => (r.c === r.n ? ['Secure', 's1'] : r.c && r.lastOk ? ['Getting there', 's2'] : ['Look again', 's3']);
  const fixed = [...new Set(L.filter((l) => l.r === 3 && l.clean && L.some((m) => m.r === 1 && m.c === l.c && !m.clean)).map((l) => l.c))], weak = rows.slice().sort((p, q) => p.part - q.part).slice(0, 2);
  const row = (l) => '<tr><td>' + l.r + '</td><td>' + l.t + '</td><td>' + (l.r === 2 ? l.pick : HORM[l.first].n) + '</td><td>' + (l.clean ? 'Right first time' : l.r === 2 ? l.right : HORM[l.c].n + (l.tries ? '' : ', with a hint')) + '</td></tr>';
  $('report').innerHTML = '<h2>' + (G.duel ? (a === b ? 'It is a draw' : 'Player ' + (a > b ? 1 : 2) + ' wins') : 'Your athlete finished ' + ord(G.place) + ' of 12') + '</h2>'
    + '<p class="lead">' + (G.duel ? 'Player 1 scored ' + a + ' and player 2 scored ' + b + '. Your athlete finished ' + ord(G.place) + ' of 12. Together you' : 'You scored ' + a + ' points and') + ' got ' + clean + ' of ' + L.length + ' decisions right first time.</p>'
    + (fixed.length ? '<p class="fb ok"><strong>You learned as you played.</strong> You missed ' + fixed.map((c) => (c === 'hold' ? 'when to release nothing' : ['adh', 'pth', 'thy'].includes(c) ? HORM[c].n : HORM[c].n.toLowerCase())).join(' and ') + ' in round 1, then got ' + (fixed.length > 1 ? 'them' : 'it') + ' right first time on race day.</p>' : '')
    + '<h3>What you know so far</h3><div class="tw"><table><thead><tr><th scope="col">Topic</th><th scope="col">Right first time</th><th scope="col">Where you are</th><th scope="col">Go over it again</th></tr></thead><tbody>' + rows.map((r) => { const s = st(r); return '<tr><th scope="row">' + TOPIC[r.k].n + '</th><td>' + r.c + ' of ' + r.n + '</td><td><span class="stt ' + s[1] + '">' + s[0] + '</span></td><td>' + (r.c === r.n ? '' : '<a href="' + SITE + '#' + TOPIC[r.k].step + '" target="_blank" rel="noopener">' + TOPIC[r.k].s + '</a>') + '</td></tr>'; }).join('') + '</tbody></table></div>'
    + '<section class="qk"><h3>Talk about it</h3>' + weak.map((r) => '<p>' + ASK[r.k] + '</p>').join('') + '</section>'
    + '<details class="rl"><summary>See every decision</summary><div class="tw"><table><thead><tr><th scope="col">Round</th><th scope="col">Situation</th><th scope="col">First answer</th><th scope="col">Result</th></tr></thead><tbody>' + L.map(row).join('') + '</tbody></table></div></details>'
    + '<p class="bt"><button type="button" class="go" id="again">Play again</button><button type="button" class="gh" id="prt">Print or save this report</button><button type="button" class="gh" id="toh">Back to the start</button></p>';
  $('again').onclick = () => newGame(G.duel); $('prt').onclick = () => { $('report').querySelector('details').open = true; window.print(); }; $('toh').onclick = home; $('again').focus({ preventScroll: true });
}

// ---------- drawing ----------
function fit(cv) { const W = cv.clientWidth, H = cv.clientHeight, d = window.devicePixelRatio || 1; if (!W || !H) return null; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); return { x, W, H }; }
const BV = { w: 236, h: 350, x: 96, y: 14 };
function drawBody() {
  const c = fit($('body')); if (!c) return; const { x, W, H } = c, s = Math.min(W / BV.w, H / BV.h); x.save(); x.translate((W - BV.w * s) / 2, (H - BV.h * s) / 2); x.scale(s, s); x.translate(-BV.x, -BV.y);
  const L = [[[[214, 84], [214, 120]], 30], [[[166, 152], [146, 220], [138, 296]], 25], [[[262, 152], [282, 220], [290, 296]], 25], [[[190, 310], [187, 400]], 36], [[[238, 310], [241, 400]], 36]], T = new Path2D('M160,142 Q214,120 268,142 Q274,160 262,200 Q256,240 262,272 Q264,312 256,322 L172,322 Q164,312 166,272 Q172,240 166,200 Q154,160 160,142 Z');
  x.globalAlpha = 1; L.forEach(([p, w]) => line(x, p, '#64748b', w + 4)); x.strokeStyle = '#64748b'; x.lineWidth = 4; x.stroke(T); x.beginPath(); x.ellipse(214, 58, 30, 36, 0, 0, 7); x.stroke(); L.forEach(([p, w]) => line(x, p, '#1e293b', w)); x.fillStyle = '#1e293b'; x.fill(T); x.beginPath(); x.ellipse(214, 58, 30, 36, 0, 0, 7); x.fill();
  organ(x, 'brain', 214, 46, 0.6, 0.6); organ(x, 'para', 214, 116, 0.5); organ(x, 'adrenal', 214, 240, 0.85); organ(x, 'pancreas', 232, 232, 0.62); organ(x, 'pituitary', 222, 68, 0.42);
  const g = GLAND.find((q) => q.k === gland); if (!g) { x.restore(); return; } const r = 15 + 3 * Math.sin(clock * 5); x.beginPath(); x.arc(g.p[0], g.p[1], r, 0, 7); x.strokeStyle = '#fde047'; x.lineWidth = 3; x.stroke(); const right = g.p[0] >= 214; tag2(x, g.n, right ? 324 : 104, g.p[1] - (g.p[1] > 200 ? 36 : 24), right ? 'right' : 'left'); x.restore();
}
function tag2(x, s, X, Y, al) { font(x, { w: 800, size: 13 }); const w = x.measureText(s).width + 14, L = al === 'right' ? X - w : X; rr(x, L, Y - 16, w, 23, 7, '#fde047'); txt(x, s, L + 7, Y, { w: 800, size: 13, col: '#0f172a' }); }
function bodyPoint(k) { const g = GLAND.find((q) => q.k === k), cv = $('body'), r = cv.getBoundingClientRect(); if (r.width < 10) { const b = document.querySelector('[data-g="' + k + '"]').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; } const s = Math.min(r.width / BV.w, r.height / BV.h); return [r.left + (r.width - BV.w * s) / 2 + (g.p[0] - BV.x) * s, r.top + (r.height - BV.h * s) / 2 + (g.p[1] - BV.y) * s]; }
function drawFx(dt) {
  const cv = $('fx'), c = fit(cv); if (!c) return; fx.forEach((f) => (f.t += dt)); fx = fx.filter((f) => f.t < f.d + f.w);
  fx.forEach((f) => { const u = seg(f.t, f.w, f.w + f.d); if (u <= 0) return; const e = ease(u), mx = (f.a[0] + f.b[0]) / 2 + f.o, my = Math.min(f.a[1], f.b[1]) + Math.abs(f.a[1] - f.b[1]) * 0.45, X = (1 - e) ** 2 * f.a[0] + 2 * (1 - e) * e * mx + e * e * f.b[0], Y = (1 - e) ** 2 * f.a[1] + 2 * (1 - e) * e * my + e * e * f.b[1]; c.x.globalAlpha = 1 - 0.7 * seg(u, 0.85, 1); horm(c.x, f.k, X, Y, 8, f.c); c.x.globalAlpha = 1; });
}

const SH = [['#f43f5e', '#1e3a8a'], ['#0ea5e9', '#334155'], ['#f59e0b', '#14532d'], ['#a78bfa', '#312e81']];
function person(x, X, Y, ph, o = {}) {
  const [top, leg_] = SH[o.c || 0], run = !o.rest, tired = o.tired || 0, skin = o.c === 2 ? '#8d5524' : o.c === 1 ? '#e0ac69' : '#fdba74';
  const limb = (a, b, L, w, col, ox, oy) => { const kx = ox + L * Math.sin(a), ky = oy + L * Math.cos(a), hx = kx + L * Math.sin(a - b), hy = ky + L * Math.cos(a - b); line(x, [[ox, oy], [kx, ky], [hx, hy]], col, w); return [hx, hy]; };
  x.save(); x.translate(X, Y); x.scale(o.s || 1, o.s || 1); const bob = run ? Math.abs(Math.sin(ph)) * 4 : Math.sin(clock * 2) * 0.6, lean = run ? 0.12 + tired * 0.35 : 0.03, hy = -40 - bob, sx = 27 * Math.sin(lean), sy = hy - 27 * Math.cos(lean);
  const leg = (p, c) => { const f = run ? limb(Math.sin(p) * 0.75 + 0.12, 0.25 + 1.15 * Math.max(0, Math.sin(p + 2.2)), 20, 8, c, 0, hy) : limb(p ? -0.12 : 0.14, 0.02, 20, 8, c, 0, hy); line(x, [[f[0], f[1]], [f[0] + 8, f[1] + 1]], '#f8fafc', 5); }, arm = (p, c) => (run ? limb(Math.sin(p) * 0.8, -1.5, 14, 5, c, sx, sy + 3) : limb(p ? -0.2 : 0.25, -0.35, 14, 5, c, sx, sy + 3));
  arm(run ? ph : 0, skin); leg(run ? ph + Math.PI : 1, '#172554'); line(x, [[0, hy], [sx, sy]], top, 14); leg(run ? ph : 0, leg_); arm(run ? ph + Math.PI : 1, skin);
  dot(x, sx + 5, sy - 13, 9.5, skin); x.beginPath(); x.arc(sx + 4, sy - 15, 10, Math.PI * 0.95, Math.PI * 1.95); x.fillStyle = o.c === 1 ? '#111827' : '#451a03'; x.fill(); x.restore();
}
const ahead = () => (shown - 72) * 3.2;
function drawCourse() {
  const c = fit($('course')); if (!c || !G) return; const { x, W, H } = c, gy = H - 18, night = scene === 'sleep', hot = scene === 'hot', go = scene === 'run' || hot || scene === 'race', tired = clamp((70 - shown) / 70), ax = W * 0.4, s = Math.min(1.25, (gy - 6) / 90);
  const g = x.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, night ? '#0f172a' : hot ? '#fbbf24' : '#93c5fd'); g.addColorStop(1, night ? '#312e81' : hot ? '#fef3c7' : '#e0f2fe'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (night) { for (let i = 0; i < 26; i++) dot(x, (i * 137) % W, (i * 53) % (gy * 0.7), 1.3, 'rgba(255,255,255,.7)'); dot(x, W - 80, 34, 15, '#fef9c3'); dot(x, W - 73, 30, 13, '#141b38'); } else dot(x, W - 80, 36, hot ? 23 : 16, '#fde047', 'rgba(253,224,71,.35)');
  const far = (w, sp, f) => { const off = (dist * sp) % w; for (let a = -1; a < W / w + 1; a++) f(a * w - off, a + Math.floor(dist * sp / w)); };
  far(260, 8, (X) => { x.fillStyle = night ? '#1e1b4b' : '#a7d8b4'; x.beginPath(); x.ellipse(X + 130, gy + 18, 170, 66, 0, 0, 7); x.fill(); });
  if (!night) far(170, 60, (X, n) => { const h = 42 + (((n * 53) % 22) + 22) % 22; x.fillStyle = '#78350f'; x.fillRect(X + 60, gy - 14, 6, 16); x.fillStyle = hot ? '#4d7c0f' : '#15803d'; x.beginPath(); x.ellipse(X + 63, gy - h * 0.62, 17, h * 0.5, 0, 0, 7); x.fill(); });
  x.fillStyle = night ? '#1e293b' : scene === 'rest' ? '#86a873' : '#475569'; x.fillRect(0, gy, W, H - gy); if (go || scene === 'gun') far(90, 60, (X) => { x.fillStyle = '#e2e8f0'; x.fillRect(X, gy + 8, 42, 3); });
  const arch = (X, label) => { const T = Math.max(4, gy - 96 * s); line(x, [[X - 62 * s, gy], [X - 62 * s, T + 8]], '#0f172a', 6); line(x, [[X + 62 * s, gy], [X + 62 * s, T + 8]], '#0f172a', 6); rr(x, X - 68 * s, T, 136 * s, 22 * s, 4, '#0f172a'); txt(x, label, X, T + 16 * s, { size: 14 * s, w: 800, col: '#fde047', align: 'center' }); };
  if (scene === 'gun') { arch(ax + 150 * s, 'START'); [[1, -138], [2, -92], [3, -46]].forEach(([k, d]) => person(x, ax + d * s, gy, 0, { rest: true, c: k, s: s * 0.94 })); }
  if (scene === 'after') arch(ax - 130 * s, 'FINISH');
  if (scene === 'race') [[1, 34], [2, 150], [3, -90]].forEach(([k, d], i) => person(x, ax + d + 26 - ahead() + Math.sin(clock * 0.7 + i * 2) * 8, gy - 2, dist * 2.6 + i * 1.7, { c: k, s: s * 0.94 }));
  if (night) { const B = ax - 70; rr(x, B, gy - 30, 165, 18, 5, '#78350f'); rr(x, B + 4, gy - 44, 157, 18, 7, '#f1f5f9'); rr(x, B + 8, gy - 54, 40, 15, 7, '#fff'); dot(x, B + 34, gy - 58, 10, '#fdba74'); x.beginPath(); x.arc(B + 31, gy - 61, 10, Math.PI * 0.75, Math.PI * 1.75); x.fillStyle = '#451a03'; x.fill(); rr(x, B + 48, gy - 56 - Math.sin(clock * 1.4) * 1.5, 112, 28, 12, '#0ea5e9'); txt(x, 'z', B + 52, gy - 70, { size: 14, w: 700, col: '#e0e7ff' }); txt(x, 'z', B + 64, gy - 80, { size: 18, w: 700, col: '#e0e7ff' }); }
  else person(x, ax, gy, dist * 2.6, { rest: !go, s, tired });
  if (tired > 0.25 && go) { const v = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.6); v.addColorStop(0, 'rgba(220,38,38,0)'); v.addColorStop(1, 'rgba(220,38,38,' + 0.5 * tired + ')'); x.fillStyle = v; x.fillRect(0, 0, W, H); }
}
function drawAlert(a, i) {
  const u = $('ur' + i); if (u) { u.style.width = Math.min(100, a.u * 100) + '%'; u.className = a.u >= 1 ? 'x' : a.u > 0.6 ? 'm' : ''; } const cv = $('dl' + i), c = cv && fit(cv); if (!c) return;
  const { x, W, H } = c, cx = W / 2, cy = H - 24, r = Math.min(W / 2 - 14, H - 34), A = (v) => Math.PI * (1 + clamp(v, 0, 100) / 100), v = a.sv === undefined ? a.from : a.sv; x.lineCap = 'butt';
  [[0, 22, '#ef4444'], [22, 40, '#f59e0b'], [40, 60, '#22c55e'], [60, 78, '#f59e0b'], [78, 100, '#ef4444']].forEach(([p, q, col]) => { x.beginPath(); x.arc(cx, cy, r, A(p) + 0.012, A(q) - 0.012); x.strokeStyle = v >= p && v < q ? col : hexA(col, 0.32); x.lineWidth = r * 0.22; x.stroke(); });
  line(x, [[cx, cy], [cx + r * Math.cos(A(v)), cy + r * Math.sin(A(v))]], '#fff', 4); dot(x, cx, cy, 6, '#fff'); txt(x, DIAL[a.dial], cx, H - 4, { size: 12.5, w: 700, col: '#d5deea', align: 'center' });
}

// ---------- the clock ----------
function step(dt) {
  clock += dt; const go = scene === 'run' || scene === 'hot' || scene === 'race'; if (go && !still) dist += dt * (1.5 + 1.6 * shown / 100); shown += (G.cond - shown) * Math.min(1, dt * 1.6);
  if (mode === 'treat') { calm = Math.max(0, calm - dt); open_.forEach((a) => { if (a.rev) { const to = a.done ? 50 : a.v; if (a.sv === undefined) a.sv = a.from; a.sv += (to - a.sv) * Math.min(1, dt * 2.2); } if (!a.done && G.timed && !calm) { a.u += dt / a.sec; if (a.u >= 1 && a.lost < 6) { const d = Math.min(6 - a.lost, dt * 0.7); a.lost += d; bump(-d); } } }); }
  if (mode === 'predict' && pre.pick !== null && pre.u < 1) pre.u = Math.min(1, pre.u + dt / (still ? 0.01 : 1.6));
}
function frame(t) {
  const dt = Math.min(0.1, lastT === null ? 0 : (t - lastT) / 1000); lastT = t;
  if (G && !$('play').hidden) { if (!paused) step(dt); drawCourse(); if (mode === 'treat') { open_.forEach(drawAlert); if (!$('ctl').hidden) drawBody(); } if (mode === 'predict') drawGraph(); }
  drawFx(dt); requestAnimationFrame(frame);
}

// ---------- buttons ----------
function home() { G = null; mode = 'home'; open_ = []; over(''); paused = false; show('home'); window.scrollTo(0, 0); }
function setPause(p) { paused = p; over(p ? '<h2>Paused</h2><p>The clock has stopped, so take time to talk it through.</p><p class="bt"><button type="button" class="go" id="res">Carry on</button></p>' : ''); if (p) $('res').onclick = () => setPause(false); }
$('solo').onclick = () => newGame(false); $('duel').onclick = () => newGame(true); $('pause').onclick = () => setPause(true);
$('quit').onclick = () => { paused = true; over('<h2>Leave this game?</h2><p>Your points will be lost.</p><p class="bt"><button type="button" class="go" id="stay">Keep playing</button><button type="button" class="gh" id="leave">Leave</button></p>'); $('stay').onclick = () => setPause(false); $('leave').onclick = home; };
$('snd').onclick = () => { sound = !sound; $('snd').setAttribute('aria-pressed', sound); $('snd').textContent = sound ? 'Sound on' : 'Sound off'; beep([[600, 0.1]]); };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mode !== 'home' && mode !== 'report') setPause(!paused); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'treat' && !paused) setPause(true); });
requestAnimationFrame(frame);
