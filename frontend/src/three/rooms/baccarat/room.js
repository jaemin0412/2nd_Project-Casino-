import { createApp } from 'vue';
import BaccaratRoomTutorial from '../../../components/games/baccarat/BaccaratRoomTutorial.vue';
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
      x: 1.85, z: 7.05, color: 0x491724, title: '바카라 안내',
      compact: true, staffLight: 13, staffYaw: -Math.PI / 2, speakingRange: 1.25,
      gestures: [
        ['👆 ↔', '검지로 이동', '좌우로 움직여 칩 금액이나 PLAYER · TIE · BANKER를 고르세요.'],
        ['✋ → ✊', '손바닥을 보인 뒤 주먹', '칩을 집고 구역을 고른 다음, 같은 동작으로 칩을 놓으세요.'],
        ['✊ 1.5초', '같은 칩 연속 놓기', '칩을 놓는 주먹을 계속 쥐면 같은 구역에 칩이 반복해서 쌓입니다. 손을 펴면 멈춥니다.'],
        ['👆 ↓', '이전 단계로', '검지를 아래로 움직이면 들고 있던 칩을 취소하고 칩 선택으로 돌아갑니다.'],
      ],
      lines: ['중앙 테이블에서 참가를 선택하세요.', 'PLAYER와 BANKER 중 9에 가까운 쪽이 이깁니다. 같으면 TIE입니다.', '금액과 구역을 확인한 뒤 베팅 완료를 눌러 제출하세요.', '왼쪽 관전 살롱에서 공개 패를 볼 수 있습니다.'],
    });
  },
  createRuntime: withRoomGuide(createBaccaratIdle, {
    mountTutorial(host, switchTarget) {
      const app = createApp(BaccaratRoomTutorial, { switchTarget });
      app.mount(host);
      return () => app.unmount();
    },
  }),
};
