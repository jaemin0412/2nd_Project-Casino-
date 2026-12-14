const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const wrap = (angle) => ((angle % TAU) + TAU) % TAU;

function smooth(t, start, end) {
  const u = Math.min(Math.max((t - start) / (end - start), 0), 1);
  return u * u * (3 - 2 * u);
}

export function makeLanding(index, count, number, startedAt, ballAngle, wheelAngle) {
  const step = TAU / count;
  const insideDistance = 4 * step;
  const startAngle = ballAngle + wheelAngle;
  let distance = wrap(index * step - startAngle);
  if (distance < 2.4) distance += TAU;

  const approachDistance = distance - insideDistance;
  const startSpeed = 6.5;
  const insideSpeed = 1.15;
  const approachTime = 2 * approachDistance / (startSpeed + insideSpeed);
  const insideTime = 2 * insideDistance / insideSpeed;

  return {
    number, startedAt, step, startAngle, wheelAngle, approachDistance,
    insideDistance, startSpeed, insideSpeed, approachTime, insideTime,
    duration: approachTime + insideTime,
  };
}

export function sampleLanding(plan, time) {
  const elapsed = Math.min(Math.max((time - plan.startedAt) / 1000, 0), plan.duration);
  const wheel = plan.wheelAngle + 1.5 * elapsed * (1 - elapsed / (2 * plan.duration));
  let traveled;
  let radius;
  let height;

  if (elapsed < plan.approachTime) {
    const t = elapsed / plan.approachTime;
    traveled = elapsed * lerp(plan.startSpeed, plan.insideSpeed, t / 2);
    radius = lerp(2.33, 1.54, smooth(t, 0.61, 0.94));
    height = lerp(0.205, 0.084, smooth(t, 0.80, 1));
  } else {
    const t = Math.min((elapsed - plan.approachTime) / plan.insideTime, 1);
    const rolled = plan.insideDistance * (2 * t - t * t);
    const bounce = Math.abs(Math.sin(Math.PI * rolled / plan.step)) * 0.095 * (1 - t);
    const drop = Math.max((t - 0.82) / 0.18, 0);

    traveled = plan.approachDistance + rolled;
    radius = lerp(1.54, 1.51, drop);
    height = lerp(0.084 + bounce, -0.118, drop * drop);
  }

  return {
    wheel, angle: plan.startAngle + traveled - wheel, radius, height,
    done: elapsed === plan.duration,
  };
}
