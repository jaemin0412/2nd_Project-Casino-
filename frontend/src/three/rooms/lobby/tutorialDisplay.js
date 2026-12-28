import * as THREE from 'three';

export function addLobbyTutorialDisplay(group, { pos, rotY }) {
  const [x, , z] = pos;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(16, 25, 26, .76)';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = 'rgba(220, 189, 129, .8)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 504, 120);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 53px Georgia';
  ctx.fillStyle = '#f2e2bf';
  ctx.fillText('Tutorial', 256, 63);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.16, .29),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }),
  );
  panel.position.set(x + Math.sin(rotY) * .12, 2.04, z + Math.cos(rotY) * .12);
  panel.rotation.y = rotY;
  group.add(panel);

  const light = new THREE.PointLight(0xffe4c8, 8, 3.1, 2);
  light.position.set(x + Math.sin(rotY) * .94, 2.56, z + Math.cos(rotY) * .94);
  group.add(light);
}
