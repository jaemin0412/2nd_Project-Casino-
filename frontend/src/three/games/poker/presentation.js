import * as T from 'three';
export const isDealerPresentation = (phase) => ['SHUFFLING', 'DEALING'].includes(phase);

export function sharpenPokerRoom(room, renderer) {
  const anisotropy = renderer.capabilities.getMaxAnisotropy();
  room.userData.sharpenedRays = 0;
  room.traverse((o) => {
    if (!o.isMesh) return;
    // Sub-pixel brass rays shimmer when seen diagonally. Give them a readable thickness.
    o.geometry.computeBoundingBox();
    const size = o.geometry.boundingBox.getSize(new T.Vector3());
    if (size.x > 0 && size.x < 0.022 && size.z < 0.04 && size.y > 0.3) {
      o.scale.x *= 1.6;
      room.userData.sharpenedRays++;
    }
    for (const m of Array.isArray(o.material) ? o.material : [o.material])
      for (const v of Object.values(m)) {
        if (v?.isTexture) {
          v.anisotropy = anisotropy;
          v.minFilter = T.LinearMipmapLinearFilter;
          v.magFilter = T.LinearFilter;
          v.needsUpdate = true;
        }
      }
  });
}

export function privateCardMaterial(card) {
  card.traverse((o) => {
    if (!o.isMesh) return;
    o.renderOrder = 53;
    const original = Array.isArray(o.material) ? o.material : [o.material];
    o.material = original.map(
      (m) =>
        new T.MeshBasicMaterial({
          map: m.map,
          color: m.map ? 0xffffff : m.color,
          transparent: true,
          opacity: 1,
          depthTest: false,
          depthWrite: false,
          toneMapped: false,
        }),
    );
    original.forEach((m) => m.dispose());
  });
}

export function tailorPokerSleeve(rig, extension) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d');
  c.fillStyle = '#293137';
  c.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    c.strokeStyle = y % 8 ? '#384147' : '#20282f';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(256, y + 14);
    c.stroke();
  }
  for (let x = 0; x < 256; x += 32) {
    c.strokeStyle = '#4b5354';
    c.lineWidth = 0.6;
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + 8, 256);
    c.stroke();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(2, 3);
  const fabric = new T.MeshStandardMaterial({ map, roughness: 0.94, metalness: 0 });
  extension.material.dispose();
  extension.material = fabric;
  extension.name = 'poker-tailored-jacket-sleeve';
  const position = extension.geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i),
      fold = 1 + 0.035 * Math.sin(y * 34) + 0.016 * Math.sin(y * 71);
    position.setX(i, position.getX(i) * fold);
    position.setZ(i, position.getZ(i) * fold);
  }
  position.needsUpdate = true;
  extension.geometry.computeVertexNormals();
  const forearm = rig.root.getObjectByName('forearm_R');
  for (const o of forearm.children) {
    if (!o.isMesh || o.geometry.type !== 'CylinderGeometry') continue;
    o.material.dispose();
    o.material =
      o.geometry.parameters.height > 0.1
        ? fabric
        : new T.MeshStandardMaterial({ color: 0xf0eadb, roughness: 0.9 });
    if (o.geometry.parameters.height > 0.1) o.name = 'poker-fabric-sleeve';
    else o.name = 'poker-shirt-cuff';
  }
  for (let i = 0; i < 3; i++) {
    const button = new T.Mesh(
      new T.SphereGeometry(0.0045, 12, 8),
      new T.MeshStandardMaterial({ color: 0xbda574, roughness: 0.45, metalness: 0.5 }),
    );
    button.position.set(0.036, -0.055 - i * 0.025, 0.008);
    button.name = 'poker-sleeve-button';
    forearm.add(button);
  }
}
