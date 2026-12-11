const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** A stiff card: only the near short edge curls during the first part of the squeeze. */
export function applyCardPeek(card, progress) {
  const p = clamp(progress, 0, 1),
    turn = clamp((p - 0.66) / 0.34, 0, 1),
    smooth = turn * turn * (3 - 2 * turn),
    angle = Math.PI * smooth;
  const curl = (p < 0.66 ? p / 0.66 : 1 - turn) * 1.45,
    mesh = card.children.find((o) => o.isMesh),
    base = mesh.userData.cardBase,
    positions = mesh.geometry.attributes.position;
  card.rotation.x = Math.PI - angle;
  card.position.y = Math.sin(angle) * 0.21;
  const key = Math.round(p * 1000);
  if (mesh.userData.peekKey === key) return angle;
  mesh.userData.peekKey = key;
  mesh.userData.bend = undefined;
  for (let i = 0; i < positions.count; i++) {
    const x = base[i * 3],
      y = base[i * 3 + 1],
      z = base[i * 3 + 2],
      u = clamp((-z - 0.025) / 0.185, 0, 1);
    let py = y,
      pz = z;
    if (u > 0 && curl > 0.001) {
      py -= ((1 - Math.cos(u * curl)) * 0.185) / curl;
      pz = -0.025 - (Math.sin(u * curl) * 0.185) / curl;
    }
    positions.setXYZ(i, x, py, pz);
  }
  positions.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
  return angle;
}
