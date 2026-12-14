import { createBaccaratIdle } from './idle.js';
import { baccaratModels } from './models.js';
import { baccaratMovement } from './movement.js';
import { baccaratSeats } from './seats.js';
import { baccaratInteractables } from './interactions.js';
import { buildBaccaratInterior } from './interior.js';

import { addRoomGuideDisplay, withRoomGuide } from '../../common/roomGuideDisplay.js';

export const baccaratRoom = {
  id: 'baccarat-room',
  bannerName: 'BACCARAT ROOM · 바카라 전용실',
  size: { width: 16, height: 6.5, depth: 16 },
  theme: {
    floorColor: 0x151319,
    wallColor: 0x17151c,
    ceilingColor: 0x101016,
    accentColor: 0xc4ae7c,
  },
  ...baccaratMovement,
  models: [...baccaratModels.filter(({ file }) => file !== '벤치의자.glb')],
  interactables: baccaratInteractables,
  seats: baccaratSeats.filter(({ id }) => id !== 'baccarat-bench'),
  lights: [
    { type: 'point', color: 0xffd1b3, intensity: 80, distance: 22, pos: [0, 4.6, -1.0], castShadow: true },
    { type: 'point', color: 0xb8cbbc, intensity: 38, distance: 16, pos: [0, 4.2, 4.0] },
  ],
  buildInterior(group) {
    buildBaccaratInterior(group);
    addRoomGuideDisplay(group, {
      x: 3.9, z: 4.55, color: 0x491724, title: '바카라 안내',
      lines: ['중앙 테이블에서 참가를 선택하세요.', '검지로 칩과 구역을 이동하고 주먹으로 선택합니다.', '확정 전 금액과 구역을 확인하세요.', '왼쪽 관전 살롱에서 공개 패를 볼 수 있습니다.'],
    });
  },
  createRuntime: withRoomGuide(createBaccaratIdle),
};
