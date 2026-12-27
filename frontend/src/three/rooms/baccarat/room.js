import { createApp } from 'vue';
import BaccaratRoomTutorial from '../../../components/games/baccarat/BaccaratRoomTutorial.vue';
import { createBaccaratIdle } from './idle.js';
import { baccaratModels } from './models.js';
import { baccaratMovement } from './movement.js';
import { baccaratSeats } from './seats.js';
import { baccaratInteractables } from './interactions.js';
import { buildBaccaratInterior } from './interior.js';

import { gameRoomGuides } from '../../common/gameRoomGuides.js';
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
      ...gameRoomGuides['baccarat-room'],
      x: 1.85, z: 7.05, color: 0x491724,
      compact: true, staffLight: 13, staffYaw: -Math.PI / 2, speakingRange: 1.25,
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
