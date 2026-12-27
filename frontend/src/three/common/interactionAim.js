export function interactionAimDistance(origin, direction, { pos, yaw, halfWidth, height }) {
  const [x, y, z] = pos;
  const normalX = Math.sin(yaw);
  const normalZ = Math.cos(yaw);
  const toward = direction.x * normalX + direction.z * normalZ;
  if (toward >= -0.0001) return Infinity;

  const distance = ((x - origin.x) * normalX + (z - origin.z) * normalZ) / toward;
  if (distance <= 0) return Infinity;

  const hitY = origin.y + distance * direction.y - y;
  const hitX = origin.x + distance * direction.x - x;
  const hitZ = origin.z + distance * direction.z - z;
  const sideways = hitX * normalZ - hitZ * normalX;
  return hitY >= 0.12 && hitY <= height && Math.abs(sideways) <= halfWidth ? distance : Infinity;
}
