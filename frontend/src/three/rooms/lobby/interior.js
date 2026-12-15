import {
  addFloorZoneCarpet,
  addWallPillar,
  addZoneDivider,
  createZoneSign,
} from '../../common/roomHelpers';
import { buildLobbyStairs } from './stairs.js';
import { buildFounderPortrait } from './founderPortrait.js';
import { buildLobbyPortals } from './portals.js';
import { buildLobbyLuxuryDecor } from './luxuryDecor.js';

export function buildLobbyInterior(group, walkableMeshes) {
  // 중앙 레드 카펫 & 분수대 카펫
  addFloorZoneCarpet(group, { x: 0, z: 0, w: 6.4, d: 21.0, color: 0x5c1118 });
  addFloorZoneCarpet(group, {
    x: 0,
    z: -0.5,
    w: 7.4,
    d: 6.2,
    color: 0x3b1218,
    borderColor: 0xf5d78e,
  });
  addZoneDivider(group, -4.0, 2.8, -2.2, 2.8);
  addZoneDivider(group, 2.2, 2.8, 4.0, 2.8);

  // 벽면 장식 기둥
  [-4.0, 4.0].forEach((x) => addWallPillar(group, x, -12.75, 8.2));
  [-5.5, 3.5].forEach((z) => addWallPillar(group, -12.75, z, 8.2));
  [-5.5, 3.0].forEach((z) => addWallPillar(group, 12.75, z, 8.2));

  // 정면 상단 웰컴 간판
  const welcomeSign = createZoneSign(
    'CASH-NO GRAND CASINO',
    'SELECT A ROOM TO PLAY',
    '#f5d78e',
    5.4,
    1.3,
  );
  welcomeSign.position.set(0, 6.2, -12.7);
  group.add(welcomeSign);

  // === 2층 VIP 라운지 전용 계단 (우측 하단 x=10.4, z=3.4 -> 11.4) ===
  buildLobbyStairs(group, walkableMeshes);

  // === 정면 3개 포탈 문 (바카라 · 룰렛 · 포커) ===
  buildLobbyPortals(group);
  buildFounderPortrait(group, { x: 6.05, y: 2.37 });
  buildFounderPortrait(group, {
  x: 3.45,
  image: '/images/founder/byounggyu-portrait.png',
  title: 'DEVELOPER',
  name: 'lobby-developer-portrait',
});
  buildFounderPortrait(group, {
    x: 8.65,
    image: '/images/founder/developer-portrait-2.png',
    title: 'DEVELOPER',
    name: 'lobby-developer-portrait-2',
  });

  // === 좌측 벽 (슬롯) · 우측 벽 (블랙잭) ===

  // === 남쪽 벽 (입구 통로 복귀 문) ===
  buildLobbyLuxuryDecor(group, { width: 26, height: 8.2, depth: 26 });
}
