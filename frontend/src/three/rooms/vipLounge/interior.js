import * as THREE from 'three';
import { addFloorZoneCarpet, addZoneDivider, createZoneSign } from '../../common/roomHelpers';
import { buildVipLoungeBar } from './bar.js';
import { buildVipLoungePortals } from './portals.js';
import { buildVipLoungeStage } from './stage.js';
import { buildVipRankingScreen } from './rankingScreen.js';
import { buildVipWindowView } from './windowView.js';
import { buildCarShowcase } from './carShowcase.js';

// 다크 대리석 타일 바닥 생성
function buildDarkMarbleFloor(group) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#18151d';
  ctx.fillRect(0, 0, 512, 512);

  // 미세한 대리석 마블링
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.moveTo(Math.random() * 512, Math.random() * 512);
    ctx.quadraticCurveTo(256, Math.random() * 512, Math.random() * 512, Math.random() * 512);
    ctx.stroke();
  }

  // 타일 줄눈 (은은한 골드 브라운)
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.14)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.strokeRect(256, 0, 256, 256);
  ctx.strokeRect(0, 256, 256, 256);
  ctx.strokeRect(256, 256, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 14);

  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 28),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.24, metalness: 0.25 })
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0.005;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);
}

export function buildVipLoungeInterior(group) {
  // 0. 다크 대리석 타일 바닥
  buildDarkMarbleFloor(group);

  // 1. 중앙 대형 라운지 소파 카펫
  addFloorZoneCarpet(group, { x: -0.8, z: -1.5, w: 7.4, d: 7.2, color: 0x33202a, borderColor: 0xfde047 });
  // 2. 좌측 대형 공연장 카펫
  addFloorZoneCarpet(group, { x: -12.0, z: -1.5, w: 6.4, d: 8.4, color: 0x3a101d, borderColor: 0xfde047 });
  // 3. 우측 프라이빗 당구대 카펫
  addFloorZoneCarpet(group, { x: 11.6, z: -2.5, w: 5.6, d: 6.8, color: 0x261d17, borderColor: 0xd4af37 });

  // 입구 동선 벨벳 차단봉 (확장된 방 기준 z: 5.5)
  addZoneDivider(group, -5.5, 5.5, -2.8, 5.5);
  addZoneDivider(group, 2.8, 5.5, 5.5, 5.5);

  // VIP 와인바 (곡선 LED 아치, 골드 백라이트, 카운터 & 바 스툴 5석)
  buildVipLoungeBar(group);

  // 뒷벽 상단 메인 간판 (z: -13.75 벽면 밀착)
  const sign = createZoneSign('AUREUM VIP LOUNGE', 'PRIVATE CONCIERGE & LIVE STAGE', '#fde047', 5.4, 1.3);
  sign.position.set(0, 5.6, -13.75);
  group.add(sign);

  // 포탈, 공연장 연출, 실시간 랭킹 보드, 우측 야경 통유리 & 포토존
  buildVipLoungePortals(group);
  buildVipLoungeStage(group);
  buildVipRankingScreen(group);
  buildVipWindowView(group);
  buildCarShowcase(group, [10.4, 0, 8.8]);
}