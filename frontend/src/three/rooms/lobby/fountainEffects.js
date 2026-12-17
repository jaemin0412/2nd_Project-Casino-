import * as THREE from 'three';
import { lobbyFountainModels, lobbyFountainScale } from './fountain.js';
import { createFountainSound } from './fountainSound.js';

// 분수대 중심 및 높이 설정 (fountain.js 배치에 맞게 미세 조정 가능)
const [FOUNTAIN_X, , FOUNTAIN_Z] = lobbyFountainModels.fountain1.pos;
const TOP_Y = 2.05;       // 상단 물줄기 시작 높이
const BASIN_Y = 0.36;     // 하단 수조 수면 높이
const TOP_RADIUS = 0.62;  // 상단 물줄기 반경

export function createLobbyFountainRuntime({ group }) {
  if (!group) return { update() {}, dispose() {} };

  const fxGroup = new THREE.Group();
  fxGroup.name = 'lobby-fountain-effects';
  fxGroup.position.set(FOUNTAIN_X, 0, FOUNTAIN_Z);

  // 1. 상단에서 포물선으로 떨어지는 물줄기·물방울 파티클
  const dropCount = 140;
  const positions = new Float32Array(dropCount * 3);
  const angles = new Float32Array(dropCount);
  const radii = new Float32Array(dropCount);
  const progress = new Float32Array(dropCount);
  const speeds = new Float32Array(dropCount);

  const resetDrop = (i, randomProgress = false) => {
    angles[i] = Math.random() * Math.PI * 2;
    radii[i] = TOP_RADIUS * (0.85 + Math.random() * 0.28);
    progress[i] = randomProgress ? Math.random() : 0;
    speeds[i] = 0.55 + Math.random() * 0.35;
  };

  for (let i = 0; i < dropCount; i++) {
    resetDrop(i, true);
  }

  const dropGeo = new THREE.BufferGeometry();
  dropGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dropMat = new THREE.PointsMaterial({
    color: 0xdbeafe,
    size: 0.065,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const drops = new THREE.Points(dropGeo, dropMat);
  fxGroup.add(drops);

  // 2. 하단 수조 수면 위 확산 파동 링 3개
  const rings = [];
  const ringGeo = new THREE.RingGeometry(0.92, 1.0, 40);
  ringGeo.rotateX(-Math.PI / 2);

  for (let i = 0; i < 3; i++) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = BASIN_Y;
    fxGroup.add(ring);
    rings.push({ mesh: ring, mat: ringMat, phase: i / 3 });
  }

  // 3. 수조 내부 은은한 수중 반사 조명
  const waterLight = new THREE.PointLight(0x7dd3fc, 12, 8);
  waterLight.position.set(0, BASIN_Y + 0.45, 0);
  fxGroup.add(waterLight);

  fxGroup.scale.setScalar(lobbyFountainScale);
  group.add(fxGroup);
  const sound = createFountainSound();

  let elapsed = 0;

  return {
    update(delta = 0.016, { playerPosition } = {}) {
      if (playerPosition) sound.update(Math.hypot(playerPosition.x - FOUNTAIN_X, playerPosition.z - FOUNTAIN_Z), delta);
      elapsed += delta;

      // 물방울 포물선 낙하 갱신
      const posAttr = dropGeo.attributes.position;
      for (let i = 0; i < dropCount; i++) {
        progress[i] += speeds[i] * delta;
        if (progress[i] >= 1) {
          resetDrop(i, false);
        }

        const t = progress[i];
        const r = radii[i] + t * 0.58; // 내려오면서 바깥쪽으로 살짝 퍼짐
        const y = TOP_Y - (TOP_Y - BASIN_Y) * (t * t); // 중력 가속 낙하
        posAttr.setXYZ(i, Math.cos(angles[i]) * r, y, Math.sin(angles[i]) * r);
      }
      posAttr.needsUpdate = true;

      // 수면 파동 링 확산 및 페이드아웃
      rings.forEach(({ mesh, mat, phase }) => {
        const cycle = (elapsed * 0.42 + phase) % 1;
        const scale = 0.7 + cycle * 0.95;
        mesh.scale.set(scale, 1, scale);
        mat.opacity = (1 - cycle) * 0.42;
      });

      // 수중 조명 미세 일렁임
      waterLight.intensity = 11 + Math.sin(elapsed * 3.8) * 2.2;
    },

    dispose() {
      sound.dispose();
      dropGeo.dispose();
      dropMat.dispose();
      ringGeo.dispose();
      rings.forEach(({ mat }) => mat.dispose());
      group.remove(fxGroup);
    },
  };
}