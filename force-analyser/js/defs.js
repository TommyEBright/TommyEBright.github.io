// Plain-English definition and general formula for each result, matched on its name.
// The worked example with the trial's own numbers stays in each result's "how".

const plain = (s) => String(s).replace(/&ndash;/g, '–').replace(/&rsquo;/g, '’').replace(/&[a-z]+;/g, ' ').replace(/<[^>]+>/g, '').trim();
const gen = (R) => !!(R && R.generic);
const dj = (R) => R && R.jump === 'dj';

// [pattern, what it is, how it is calculated]; first match wins, so specific names come first
const D = [
  // ---------- reflexive eccentric squat ----------
  [/^System weight/, 'The weight of everything that moves together: the participant plus any dumbbells. It is the force on the plate while standing still, and it is subtracted from the force before working out acceleration.', 'W = mean force while standing still before the drop (the weighing).'],
  [/^System mass/, 'The mass of the participant plus any dumbbells. Force is divided by it to get acceleration, and relative results (N/kg) use it.', 'm = W ÷ g, with g = 9.81 m/s².'],
  [/^Peak braking force above system weight/, 'How far force rises above the system weight while the drop is being stopped. This net force is what decelerates the body and the load.', 'Peak braking force − system weight.'],
  [/^Relative peak braking force/, 'Peak braking force per kg of the system (participant + load), so trials with different loads can be compared.', 'Peak braking force ÷ system mass (N/kg).'],
  [/^Peak deceleration/, 'The biggest upward acceleration while the drop is being stopped: how hard the brakes go on.', '(Peak braking force − system weight) ÷ system mass.'],
  [/^Mean deceleration/, 'The average rate at which the downward velocity is taken away during braking.', 'Peak downward velocity ÷ braking duration.'],
  [/^Time to peak force \(from the lowest force\)/, 'How long it takes to go from the lowest force in the drop to the peak braking force: how quickly the brakes go on.', 'Time of peak braking force − time force starts to rise from its lowest level.'],
  [/^Peak force in the first 50 ms/, 'The sharp spike that often comes in the first few milliseconds as the fall is caught, like the impact peak of a landing.', 'The largest force in the 50 ms after force starts to rise from its lowest level.'],
  [/^Peak force after the first 50 ms/, 'The broader peak of the braking effort itself, after any impact spike.', 'The largest force from 50 ms into the rise to the end of braking.'],
  [/^Time at the lowest force/, 'How long force stays at its lowest level during the drop. Near 0 N the participant is close to free fall.', 'Time force stays within 20 N (or 2% of the system weight) of the lowest force.'],
  [/^Time to peak force \(from the start of braking\)/, 'How long after force comes back up to the system weight (peak downward velocity) the peak braking force arrives.', 'Time of peak braking force − time of peak downward velocity.'],
  [/^Drop depth/, 'How far the centre of mass drops from standing to the end of braking.', 'Displacement at the end of braking, from integrating velocity.'],
  [/^Braking distance/, 'How far the centre of mass travels while the drop is being stopped.', 'Displacement at peak downward velocity − displacement at the end of braking.'],
  [/^Displacement at peak downward velocity/, 'How far the centre of mass has dropped when braking starts.', 'Displacement at peak downward velocity, from integrating velocity.'],
  [/^Eccentric stiffness/, 'Net braking force per metre of braking distance. Higher means the drop is stopped over a shorter distance for the force produced.', '(Peak braking force − system weight) ÷ braking distance.'],
  [/^Mean braking power/, 'The average rate at which energy is absorbed while the drop is stopped (negative because force is up and velocity is down).', 'The mean of F × v during braking.'],
  [/^RFD, lowest force to peak force/, 'Rate of force development from the lowest force in the drop to the peak braking force: the average rate at which the brakes go on.', 'RFD = (peak braking force − force where it starts to rise from its lowest level) ÷ time between them.'],
  [/^RFD 0–(\d+) ms from the lowest force/, (R, m) => 'How quickly force rises in the first ' + m[1] + ' ms after it leaves its lowest level in the drop.', (R, m) => 'RFD = (F ' + m[1] + ' ms later − F where it starts to rise) ÷ ' + (m[1] / 1000) + ' s.'],
  [/^Peak RFD/, (R) => R && R.jump === 'res' ? 'The fastest rise in force over any 20 ms between the lowest force and peak braking force.' : 'The fastest rise in force over any 20 ms between onset and peak force.', () => 'Peak RFD = the largest (F(t + 20 ms) − F(t)) ÷ 0.02 s.'],
  [/^Time to stabilise \(from the end of braking\)/, 'How long force takes to settle back to the system weight once the drop has been stopped.', 'First moment force stays within 5% of the system weight for 0.5 s − end of braking.'],
  [/^Force range while settling/, 'How much force swings up and down while the participant settles at the bottom.', 'Highest − lowest force from the end of braking until force settles.'],
  [/^Braking duration/, (R) => R && R.jump === 'res' ? 'Time from peak downward velocity until the drop has been stopped.' : null, (R) => R && R.jump === 'res' ? 'Time when velocity is back to 5% of its peak − time of peak downward velocity.' : null, 'res'],
  // ---------- 10/5 repeated hop test ----------
  [/^10\/5 RSI/, 'Reactive strength index of the 10/5 test: the mean of the 5 best hops. It rewards hopping high with little time on the ground.', 'RSI = flight time ÷ contact time for each hop (as Hawkin Dynamics); the mean of the 5 highest values.'],
  [/^Best RSI/, 'The single best hop by RSI.', 'The largest flight time ÷ contact time.'],
  [/^RSI, mean of the best 3/, 'The mean RSI of the 3 best hops.', 'Mean of the 3 largest values of flight time ÷ contact time.'],
  [/^RSI, mean of every hop/, 'The mean RSI over every hop, including the weaker ones (e.g. the first and last).', 'Mean of flight time ÷ contact time over every hop.'],
  [/^RSI from jump height/, 'RSI with jump height (in metres) instead of flight time, in m/s (Flanagan and Comyns, 2008). It ranks hops in the same order.', 'Jump height (g t² ÷ 8) ÷ contact time.'],
  [/^Contact time, mean/, 'How long the feet were on the plate in each hop, averaged.', 'Contact time = take-off − landing.'],
  [/^Flight time, mean/, 'How long the participant was in the air after each hop, averaged.', 'Flight time = next landing − take-off.'],
  [/^Jump height, mean/, 'How high the centre of mass rose in each hop, from its flight time, averaged.', 'h = g t² ÷ 8, where t is the flight time.'],
  [/^Peak force, mean of the best 5/, 'The biggest force in each of the 5 best contacts, averaged.', 'Mean of the peak force in each contact.'],
  [/^Hops found/, 'How many hops (a contact followed by a flight) came after the first jump.', 'Counted from the contacts on the plate.'],
  // ---------- body ----------
  [/^Body weight/, 'The participant’s weight: the force they push down with when standing still. Every other result depends on it, because it is subtracted from the force before working out acceleration.',
    'W = mean force while the participant stands still (the weighing).'],
  [/^Body mass/, 'How much mass the participant has. It is needed to turn force into acceleration.', 'm = W ÷ g, with g = 9.81 m/s².'],

  // ---------- jump outcomes ----------
  [/^Jump height \(from take-off velocity\)/, 'How high the centre of mass rises after take-off. This is the impulse–momentum method and the most accurate jump height from a force platform.',
    'h = v² ÷ 2g, where v is the take-off velocity.'],
  [/^Jump height \(from flight time\)/, 'Jump height estimated from how long the participant was in the air. It assumes they land in the same position they took off in.',
    'h = g × t² ÷ 8, where t is the flight time.'],
  [/^Flight time \(/, 'Time with no foot on a plate between one contact and the next (the flight phase of running).', 'Flight time = next foot contact − toe-off.'],
  [/^Flight time/, 'Time in the air, from take-off to landing.', 'Flight time = landing − take-off, both found where the force crosses the contact threshold.'],
  [/^Vertical take-off velocity/, 'The upward speed of the centre of mass at the instant the feet leave the plate. It decides how high the centre of mass rises.',
    'a = (F − W) ÷ m at every sample; v = ∫a dt from rest at the start of movement to take-off.'],
  [/^Take-off velocity/, 'The upward speed of the centre of mass at the instant the feet leave the plate. It alone decides how high the jump goes.',
    'a = (F − W) ÷ m at every sample; v = ∫a dt from rest at the start of movement to take-off.'],
  [/^Time to take-off/, 'The whole jump from the start of movement until the feet leave the plate (also called contraction time). Shorter means a quicker jump. In a squat jump it equals the propulsion duration.', 'Time to take-off = take-off − start of movement.'],
  [/^RSImod/, 'Reactive strength index modified: jump height relative to how long the jump took. It rewards jumping both high and quickly.', 'RSImod = jump height (take-off velocity) ÷ time to take-off.'],
  [/^RSI \(from take-off velocity\)/, 'Reactive strength index using the more accurate take-off velocity jump height.', 'RSI = jump height (take-off velocity) ÷ ground contact time.'],
  [/^RSI/, 'Reactive strength index: how high the participant jumps relative to how long they spend on the ground. It shows how well they use a fast stretch–shortening cycle.',
    'RSI = jump height (flight time) ÷ ground contact time.'],
  [/^Ground contact time/, (R) => gen(R) ? 'Time a foot is on the plate.' : 'Time on the plate between landing from the box and taking off again.', (R) => gen(R) ? 'Ground contact time = toe-off − foot contact.' : 'Ground contact time = take-off − touchdown.'],
  [/^Peak (vertical )?power/, 'The highest rate at which the ground reaction force does work on the centre of mass before take-off.', 'P = F × v at every sample; the largest value before take-off.'],

  // ---------- unweighting ----------
  [/^Unweighting duration/, 'Time from the start of movement until the downward velocity peaks. Force is below bodyweight, so the participant is dropping.',
    'Unweighting duration = time of peak downward velocity − start of movement.'],
  [/^Peak downward velocity/, 'The fastest the centre of mass moves down during the countermovement.', 'The most negative v(t). It happens where force rises back through bodyweight.'],
  [/^Unweighting impulse/, 'Net impulse during unweighting (the shaded area below bodyweight). It sets how fast the participant is moving down.',
    'Net impulse = ∫(F − W) dt over unweighting = m × peak downward velocity.'],

  // ---------- braking / touchdown ----------
  [/^Braking duration/, (R) => dj(R) ? 'Time from touchdown to the lowest point, while the downward movement is being stopped.' : 'Time from peak downward velocity to the lowest point. Net force is upwards, so the drop is being slowed down.',
    (R) => dj(R) ? 'Braking duration = time of zero velocity − touchdown.' : 'Braking duration = time of zero velocity − time of peak downward velocity.'],
  [/^Peak braking force/, (R) => gen(R) ? 'The largest backwards horizontal force in a contact, which slows the participant down.' : dj(R) ? 'The largest force from touchdown to the lowest point, while the drop is being stopped (often called the peak impact force).' : 'The largest force while the downward movement is being slowed.',
    (R) => gen(R) ? 'The most negative front–back force, given as a size.' : 'The maximum of F(t) during braking.'],
  [/^Mean braking force/, 'The average force while the downward movement is being slowed.', 'The mean of every force sample during braking.'],
  [/^Braking impulse \(net\)/, (R) => 'Net impulse during braking. It stops the downward movement, so it is the same size as ' + (dj(R) ? 'the momentum at touchdown.' : 'the unweighting impulse.'),
    'Net impulse = ∫(F − W) dt over braking = m × (0 − velocity at the start of braking).'],
  [/^Braking impulse$/, 'The impulse of the backwards horizontal force in a contact: how much the contact slows the participant down.', 'The area of the negative part of the front–back force, given as a size.'],
  [/^Braking RFD/, 'Braking rate of force development: how quickly force rises while the drop is being slowed.', 'Braking RFD = (force at the start of propulsion − force at peak downward velocity) ÷ braking duration.'],
  [/^Countermovement depth/, (R) => dj(R) ? 'How far the centre of mass sinks after touchdown before pushing back up.' : 'How far the centre of mass drops in the countermovement.', (R) => dj(R) ? 's = ∫v dt from touchdown to the lowest point.' : 's = ∫v dt; depth is the displacement at the lowest point.'],
  [/^Peak braking power/, 'The most negative power during braking: the fastest rate at which energy is absorbed.', 'P = F × v at every sample; the most negative value during braking.'],
  [/^Vertical stiffness/, 'How much force it takes to lower the centre of mass by each metre. The body acts like a spring, and a stiffer spring gives less.', 'k = peak braking force ÷ countermovement depth.'],
  [/^Touchdown velocity/, 'The downward speed of the centre of mass when the feet first hit the plate after the drop.',
    'Backward integration from standing still after landing (v = 0) back to touchdown, or −√(2gh) from the box height.'],
  [/^Effective drop height/, 'How far the centre of mass actually fell from the box, which is rarely exactly the box height.', 'h = v² ÷ 2g, where v is the touchdown velocity.'],

  // ---------- propulsion ----------
  [/^Propulsion duration/, (R) => R && R.jump === 'sj' ? 'Time from the start of the push to take-off. In a squat jump the push starts from a still squat.' : 'Time from the lowest point (velocity zero) to take-off, while the participant pushes upwards.', (R) => R && R.jump === 'sj' ? 'Propulsion duration = take-off − start of movement.' : 'Propulsion duration = take-off − time of zero velocity.'],
  [/^Peak propulsive force/, (R) => gen(R) ? 'The largest forwards horizontal force in a contact, which pushes the participant on.' : 'The largest force while pushing upwards to take-off.',
    (R) => gen(R) ? 'The maximum of the front–back force.' : 'The maximum of F(t) during propulsion.'],
  [/^Mean propulsive force/, 'The average force while pushing upwards to take-off.', 'The mean of every force sample during propulsion.'],
  [/^Propulsive impulse \(net\)/, 'Net impulse during propulsion. Starting from rest, it sets take-off velocity and therefore jump height.', 'Net impulse = ∫(F − W) dt over propulsion = m × take-off velocity.'],
  [/^Propulsive impulse$/, 'The impulse of the forwards horizontal force in a contact: how much the contact speeds the participant up.', 'The area of the positive part of the front–back force.'],
  [/^Mean propulsive power/, 'The average rate of doing work while pushing upwards.', 'The mean of F × v during propulsion.'],
  [/^Peak velocity/, 'The fastest upward speed of the centre of mass, reached just before take-off.', 'The maximum of v(t).'],
  [/^Push-off distance/, 'How far the centre of mass rises while the feet are still on the plate.', 'Displacement at take-off − displacement at the start of the push.'],
  [/^Work done during propulsion/, 'The energy the push gives the body.', 'W = ∫F ds (the area under force against displacement) = ½mv² at take-off + mg × rise of the centre of mass.'],
  [/^Force at the start of propulsion/, (R) => R && R.jump === 'sj' ? 'The force as the push starts, from a still squat (velocity is zero). It should be close to bodyweight; compare it with a CMJ, where the countermovement lets the push start well above bodyweight.' : 'The force at the lowest point, where velocity is zero and the push upwards begins (also called force at zero velocity). A higher value means the push starts from a stronger position.',
    (R) => R && R.jump === 'sj' ? 'F at the start of movement.' : 'F at the sample where the centre of mass velocity is zero.'],
  [/^Countermovement check/, 'In a squat jump, the largest dip below bodyweight just before the push. A true squat jump has none.', 'Dip = W − the lowest force in the second before the push.'],
  [/^Time to peak force/, (R) => gen(R) ? 'Time from the onset of the pull to the largest force.' : 'Time from the start of the push to the largest force.', 'Time to peak force = time of peak force − time of the start (onset).'],
  [/^Peak RFD/, 'The fastest rise in force over any 20 ms between onset and peak force.', 'Peak RFD = the largest (F(t + 20 ms) − F(t)) ÷ 0.02 s.'],
  [/^RFD 0–(\d+)/, (R, m) => 'Rate of force development: how quickly force rises in the first ' + m[1] + ' ms. It matters most when there is little time to produce force.',
    (R, m) => 'RFD = (F at ' + m[1] + ' ms − F at the start) ÷ ' + (m[1] / 1000) + ' s.'],
  [/^Mean rate of force development/, 'The average rate at which force rises from the start of the window to the peak.', 'RFD = (peak force − force at the start) ÷ time to peak.'],

  // ---------- landing ----------
  [/^Peak landing force/, 'The largest force after landing.', 'The maximum of F(t) after landing (before the lowest point).'],
  [/^Time to peak landing force/, 'Time from landing to the largest landing force. Shorter means a more sudden impact.', 'Time to peak = time of peak landing force − time of landing.'],
  [/^Loading rate \(landing/, 'How quickly force builds after landing. A higher rate means a harsher impact.', 'Loading rate = (peak landing force − force at landing) ÷ time to peak.'],
  [/^Landing duration/, 'Time from landing until the centre of mass stops moving down. Longer means a softer landing.', 'Landing duration = time of zero velocity after landing − time of landing.'],
  [/^Landing depth/, 'How far the centre of mass sinks after landing.', 'Displacement at landing − displacement at the lowest point.'],
  [/^Landing velocity/, 'The downward speed of the centre of mass as the feet land.', 'v(t) at landing, from integrating acceleration.'],
  [/^Impulse in the first 100 ms/, 'The impulse taken in the first 100 ms after touchdown, a measure of the initial impact.', 'Impulse = ∫F dt from touchdown to 100 ms later.'],
  [/^Time to stabilise/, 'Time from touchdown until the participant is stable (the point you marked).', 'Time to stabilise = stable − touchdown.'],
  [/^Mean force \(touchdown/, 'The average force from touchdown until stable.', 'Mean force = impulse ÷ time.'],
  [/^Net impulse \((touchdown|above)/, 'The impulse above bodyweight: the part of the force that changes the centre of mass velocity.', 'Net impulse = ∫F dt − W × time = ∫(F − W) dt.'],

  // ---------- left vs right ----------
  [/: left vs right$|^Asymmetry at peak/, 'The difference between the left and right plates for this result, as a % of the bigger side.', 'Asymmetry = (left − right) ÷ the bigger × 100. Positive means the left was higher.'],
  [/force at peak$/, 'The force under this side at the moment of peak total force.', 'This plate’s force at the time of peak total force.'],

  // ---------- standing long jump ----------
  [/^Horizontal take-off velocity/, 'The forward speed of the centre of mass at take-off, the main driver of jump distance.', 'a = Fh ÷ m at every sample; v = ∫a dt from rest to take-off.'],
  [/^Resultant take-off velocity/, 'The overall take-off speed, combining forwards and upwards.', 'v = √(horizontal² + vertical²).'],
  [/^Take-off angle/, 'The direction of travel at take-off, measured above the horizontal.', 'Angle = tan⁻¹(vertical velocity ÷ horizontal velocity).'],
  [/^Rise of the centre of mass/, 'How much higher the centre of mass goes during the flight.', 'h = v² ÷ 2g, with the vertical take-off velocity.'],
  [/^Horizontal impulse \(net\)/, 'Net forward impulse before take-off. It sets the horizontal take-off velocity.', 'Net impulse = ∫Fh dt = m × horizontal take-off velocity.'],
  [/^Horizontal propulsive impulse/, 'The impulse of the forwards horizontal force.', 'The area of the positive part of the horizontal force.'],
  [/^Horizontal braking impulse/, 'The impulse of the backwards horizontal force (e.g. rocking back at the start).', 'The area of the negative part of the horizontal force, given as a size.'],
  [/^Peak horizontal force/, 'The largest forwards force before take-off.', 'The maximum of Fh(t) before take-off.'],
  [/^Mean horizontal force/, 'The average forwards force during propulsion.', 'The mean of Fh(t) from the lowest point to take-off.'],
  [/^Peak horizontal power/, 'The highest rate of doing work in the forwards direction.', 'P = Fh × vh at every sample; the largest value.'],
  [/^Peak total power/, 'The highest combined (vertical + horizontal) power on the centre of mass.', 'P = Fv × vv + Fh × vh at every sample; the largest value.'],
  [/^Mean total power/, 'The average combined (vertical + horizontal) power during propulsion.', 'The mean of Fv × vv + Fh × vh from the lowest point to take-off.'],
  [/^Peak resultant force/, 'The largest combined ground reaction force.', 'F = √(Fv² + Fh²) at every sample; the largest value.'],
  [/^Force angle at peak/, 'The direction of the ground reaction force at its largest, above the horizontal (90° is straight up).', 'Angle = tan⁻¹(Fv ÷ Fh) at the peak resultant force.'],
  [/^Mean force angle/, 'The average direction of the ground reaction force during propulsion, above the horizontal.', 'The mean of tan⁻¹(Fv ÷ Fh) from the lowest point to take-off.'],
  [/^Ratio of forces/, 'How much of the push is directed forwards.', 'RF = Fh ÷ resultant force × 100, averaged over propulsion.'],
  [/^Horizontal to vertical impulse ratio/, 'How the push is shared between forwards and upwards. Above 1 means more went forwards.', 'Ratio = net horizontal impulse ÷ net vertical impulse.'],

  // ---------- walking and running ----------
  [/^First peak/, 'The first vertical force peak in walking, as the leg takes the body’s weight.', 'The maximum of Fz in the first half of contact.'],
  [/^Mid-stance minimum/, 'The dip in force between the two walking peaks, as the body rises over the foot.', 'The minimum of Fz between the two peaks.'],
  [/^Second peak/, 'The second vertical force peak in walking, as the foot pushes off.', 'The maximum of Fz in the second half of contact.'],
  [/^Loading rate \(contact/, 'How quickly force builds as the foot lands.', 'Loading rate = (first peak − force at contact) ÷ time between them.'],
  [/^Active peak/, 'The largest vertical force in a running contact, around mid-stance.', 'The maximum of Fz during contact.'],
  [/^Impact peak/, 'A brief early spike as the foot strikes (often with a heel strike). It may be absent with a forefoot strike.', 'The first clear peak in the first 40% of contact.'],
  [/^Loading rate \(20/, 'How quickly force rises during the early part of contact, using the straightest part of the curve.', 'Loading rate = (F at 80% − F at 20% of the peak) ÷ time between them.'],
  [/^Vertical impulse/, 'The area under the vertical force during contact.', 'Impulse = ∫Fz dt from foot contact to toe-off.'],
  [/^Net front–back impulse/, 'The overall effect of a contact on forwards speed. Positive means the participant sped up.', 'Net impulse = propulsive impulse − braking impulse.'],
  [/^Step time/, 'Time from one foot contact to the next.', 'Step time = next foot contact − foot contact. Step frequency = 1 ÷ step time.'],
  [/^Double support/, 'Time with both feet on the ground in walking.', 'Double support = toe-off of the first foot − foot contact of the next.'],

  // ---------- isometric pull ----------
  [/^Baseline force/, 'The force before the pull starts: bodyweight plus any pull already on the bar (pre-tension).', 'The mean force over the still period before the pull.'],
  [/^Baseline SD/, 'How much the force varied before the pull. A steadier start lets the onset be found more precisely.', 'The standard deviation of the baseline force.'],
  [/^Onset threshold/, 'The force that marks the start of the pull.', 'Threshold = baseline + k × baseline SD. Onset is the first sample above it.'],
  [/^Pre-tension/, 'How hard the participant was already pulling before the onset. Too much hides the early rise in force.', 'Pre-tension = baseline − bodyweight.'],
  [/^Steadiness/, 'How still the participant was before pulling.', 'Steadiness = 5 × baseline SD.'],
  [/^Net peak force/, 'The force produced above bodyweight.', 'Net peak force = peak force − bodyweight.'],
  [/^Relative peak force/, 'Peak force scaled to body mass, to compare people of different sizes.', 'Relative peak force = peak force ÷ body mass.'],
  [/^Peak force above baseline/, 'The force produced above the starting force.', 'Peak force − baseline.'],
  [/^Pull duration/, 'How long the pull lasted.', 'Pull duration = end of pull − onset.'],
  [/^Mean force \(onset/, 'The average force during the pull.', 'Mean force = impulse ÷ time.'],
  [/^Net force at (\d+)/, (R, m) => 'The force above bodyweight ' + m[1] + ' ms after onset, showing early force production.', (R, m) => 'F at ' + m[1] + ' ms − bodyweight.'],
  [/^Relative force at (\d+)/, (R, m) => 'The force ' + m[1] + ' ms after onset, scaled to body mass.', (R, m) => 'F at ' + m[1] + ' ms ÷ body mass.'],
  [/^Force above baseline at (\d+)/, (R, m) => 'The force above the starting force ' + m[1] + ' ms after onset.', (R, m) => 'F at ' + m[1] + ' ms − baseline.'],
  [/^Force at (\d+)/, (R, m) => 'The force ' + m[1] + ' ms after onset, showing early force production.', (R, m) => 'F at the sample ' + m[1] + ' ms after onset.'],
  [/^Net impulse 0–(\d+)/, (R, m) => 'The impulse above bodyweight (or baseline) in the first ' + m[1] + ' ms of the pull.', (R, m) => '∫(F − W) dt from onset to ' + m[1] + ' ms.'],
  [/^Impulse 0–(\d+)/, (R, m) => 'The area under the force in the first ' + m[1] + ' ms of the pull.', (R, m) => '∫F dt from onset to ' + m[1] + ' ms.'],

  // ---------- any window, and shared names ----------
  [/^Duration/, 'The length of the window.', 'Duration = end − start.'],
  [/^Time of peak/, 'When the largest force happened, measured from the start of the window.', 'Time of peak − start of the window.'],
  [/^Minimum force/, (R) => gen(R) ? 'The smallest force in the window.' : 'The lowest force while unweighting: how much the participant lets go to drop.',
    (R) => gen(R) ? 'The minimum of F(t) in the window.' : 'The minimum of F(t) during unweighting.'],
  [/^Mean force/, 'The average force in the window.', 'Mean force = impulse ÷ duration.'],
  [/^Impulse/, 'The area under the force–time curve: force multiplied by how long it acted.', 'Impulse = ∫F dt (trapezoid rule).'],
  [/^Peak (vertical )?force/, (R) => R && R.type === 'iso' ? 'The largest force reached during the pull.' : gen(R) ? 'The largest force in the window.' : 'The largest vertical force between ' + (dj(R) ? 'touchdown' : 'the start of movement') + ' and take-off.',
    (R) => gen(R) ? 'The maximum of F(t) in the window.' : 'The maximum of F(t) up to take-off.'],
];

export function defFor(name, R) {
  const p = plain(name);
  for (const [re, what, calc] of D) {
    const m = p.match(re);
    if (!m) continue;
    const w = typeof what === 'function' ? what(R, m) : what; if (w === null) continue;
    return { what: w, calc: typeof calc === 'function' ? calc(R, m) : calc };
  }
  return null;
}
