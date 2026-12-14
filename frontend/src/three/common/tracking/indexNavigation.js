const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Faster tracking during a deliberate stroke, more smoothing during small jitter.
export function followIndex(previous, point, deltaSeconds) {
  if (!previous) return { x: point.x, y: point.y };
  const distance = Math.hypot(point.x - previous.x, point.y - previous.y);
  const response = 16 + clamp(distance * 440, 0, 30);
  const blend = 1 - Math.exp(-response * clamp(deltaSeconds, 0.01, 0.12));
  return {
    x: previous.x + (point.x - previous.x) * blend,
    y: previous.y + (point.y - previous.y) * blend,
  };
}

export function indexTravel(palmWidth) {
  return clamp(palmWidth * 0.16, 0.019, 0.035);
}
