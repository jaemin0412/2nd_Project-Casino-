import { POKER_SIZE } from './layout.js';
import { createPokerRuntime } from './runtime.js';
import { pokerModels } from './models.js';
import { pokerMovement } from './movement.js';
import { pokerInteractables } from './interactions.js';
import { buildPokerInterior } from './interior.js';

import { addRoomGuideDisplay, withRoomGuide } from '../../common/roomGuideDisplay.js';

export const pokerRoom = {
  id: 'poker-room',
  bannerName: 'THE EMERALD SOCIETY · DICE CLUB',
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
    buildPokerInterior(group, { dice: true });
    addRoomGuideDisplay(group, {
      x: 2.1, z: 8.65, color: 0x123e34, title: '에메랄드 주사위 안내',
      compact: true, staffLight: 13, staffYaw: -Math.PI / 2, speakingRange: 1.4,
      lines: [
        '가운데 테이블에서 식보, 척어럭, 크랩스를 고를 수 있어요.',
        '식보는 주사위 세 개의 합을 맞혀요. 척어럭은 내가 고른 숫자가 나오는지 봐요.',
        '크랩스는 친구와 함께 들어가고, 차례가 된 사람이 주사위 두 개를 던져요.',
      ],
      gestures: [
        ['👆 ↔', '검지로 이동', '검지를 좌우로 움직여 행동이나 카드를 고르세요.'],
        ['✋ → ✊', '손바닥을 보인 뒤 주먹', '선택한 항목을 확정하세요.'],
        ['↔', '고개 돌리기', '카메라를 켜고 고개를 움직이면 좌석의 시점이 따라 움직입니다.'],
      ],
    });
  },
  createRuntime: withRoomGuide((options) => createPokerRuntime(options, { dice: true })),
};
