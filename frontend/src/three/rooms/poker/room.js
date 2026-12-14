import { POKER_SIZE } from './layout.js';
import { createPokerRuntime } from './runtime.js';
import { pokerModels } from './models.js';
import { pokerMovement } from './movement.js';
import { pokerSeats } from './seats.js';
import { pokerInteractables } from './interactions.js';
import { buildPokerInterior } from './interior.js';

import { addRoomGuideDisplay, withRoomGuide } from '../../common/roomGuideDisplay.js';

export const pokerRoom = {
  id: 'poker-room',
  bannerName: 'THE EMERALD SOCIETY · POKER CLUB',
  size: POKER_SIZE,
  theme: {
    floorColor: 0x101b18,
    wallColor: 0x0b1815,
    ceilingColor: 0x0d1210,
    accentColor: 0xf59e0b,
  },
  ...pokerMovement,
  models: [...pokerModels],
  interactables: pokerInteractables,
  seats: pokerSeats,
  lights: [
    {
      type: 'point',
      color: 0xffd58a,
      intensity: 80,
      distance: 22,
      pos: [0, 5, 0.4],
      castShadow: false,
    },
    { type: 'point', color: 0xf59e0b, intensity: 40, distance: 16, pos: [0, 4.2, 4.2] },
  ],
  buildInterior(group) {
    buildPokerInterior(group);
    addRoomGuideDisplay(group, {
      x: 3.2, z: 7, color: 0x123e34, title: '에메랄드 포커 안내',
      lines: ['테이블에서 참가할 수 있습니다.', '홀덤은 개인 카드 두 장과 공용 카드로 진행합니다.', '관람은 테이블 옆 소파를 이용하세요.'],
    });
  },
  createRuntime: withRoomGuide(createPokerRuntime),
};
