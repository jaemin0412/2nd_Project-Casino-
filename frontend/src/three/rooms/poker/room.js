import { createApp } from 'vue';
import DiceTutorial from '../../../components/games/dice/DiceTutorial.vue';
import { POKER_SIZE } from './layout.js';
import { createPokerRuntime } from './runtime.js';
import { pokerModels } from './models.js';
import { pokerMovement } from './movement.js';
import { pokerInteractables } from './interactions.js';
import { buildPokerInterior } from './interior.js';

import { gameRoomGuides } from '../../common/gameRoomGuides.js';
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
      ...gameRoomGuides['poker-room'],
      x: 2.1, z: 8.65, color: 0x123e34,
      compact: true, staffLight: 13, staffYaw: -Math.PI / 2, speakingRange: 1.4,
    });
  },
  createRuntime: withRoomGuide((options) => createPokerRuntime(options, { dice: true }), {
    mountTutorial(host, switchTarget) {
      const app = createApp(DiceTutorial, { switchTarget });
      app.mount(host);
      return () => app.unmount();
    },
  }),
};
