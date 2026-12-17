import * as THREE from 'three';
import { createZoneSign } from '../../common/roomHelpers.js';

export const holdemRoom = {
  id: 'holdem-room',
  bannerName: "CASH-NO CASINO · HOLD'EM ROOM",
  size: { width: 18, height: 6.5, depth: 18 },
  theme: {
    floorColor: 0x13261e,
    wallColor: 0x161918,
    ceilingColor: 0x0e1110,
    accentColor: 0xf59e0b,
  },
  spawnPos: [0, 1.7, 6.8],
  spawnLookAt: [0, 1.5, -1.0],
  models: [
    { file: '칩 모음.glb', pos: [0, 0.94, -1.2], rotY: 0, targetHeight: 0.1, snapBottomY: 0.94, noCastShadow: true },
    { file: '게임의자.glb', pos: [-1.4, 0, 1.4], rotY: 0.4, targetHeight: 0.88, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [1.4, 0, 1.4], rotY: -0.4, targetHeight: 0.88, snapBottomY: 0 },
    { file: '천장 샹들리에.glb', pos: [0, 6.5, -1.0], rotY: 0, targetHeight: 2.35, snapTopY: 6.5, noCastShadow: true },
  ],
  interactables: [
    { id: 'holdem-table', type: 'holdem-table', name: '텍사스 홀덤 테이블 입장', pos: [0, 0, -1.0], radius: 3.2 },
    { id: 'lobby-room', type: 'portal', name: '메인 로비', pos: [0, 0, 8.2], radius: 2.8 },
  ],
  seats: [],
  lights: [
    { type: 'point', color: 0xffdf9e, intensity: 85, distance: 24, pos: [0, 4.6, -1.0], castShadow: true },
    { type: 'point', color: 0x34d399, intensity: 36, distance: 16, pos: [0, 3.8, 3.0] },
  ],
  buildInterior(group) {
    const sign = createZoneSign("TEXAS HOLD'EM", 'PRIVATE POKER SALON', '#fbbf24', 4.4, 1.1);
    sign.position.set(0, 4.2, -8.6);
    group.add(sign);

    const table = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.35, 0.85, 32),
      new THREE.MeshStandardMaterial({ color: 0x184734, roughness: 0.75, metalness: 0.15 }),
    );
    table.position.set(0, 0.425, -1.0);
    table.name = 'holdem-temp-table';
    group.add(table);
  },
};