import { createApp } from 'vue';
import BlackjackRoomTutorial from '../../../components/games/blackjack/BlackjackRoomTutorial.vue';
import { blackjackModels } from './models.js';
import { blackjackTableModels } from './table.js';
import { blackjackDealerModels } from './dealer.js';
import { blackjackMovement } from './movement.js';
import { blackjackSeats } from './seats.js';
import { blackjackInteractables } from './interactions.js';
import { buildBlackjackInterior } from './interior.js';
import { createBlackjackRuntime } from './runtime.js';
import { withRoomGuide } from '../../common/roomGuideDisplay.js';
import { createBrandPopup, buildBlackjackPopupInterior } from './brandPopup.js';
import { productInteractables, resolveShelfProduct } from './productInteractions.js';
import { BLACKJACK_SIZE } from './layout.js';
export const blackjackMarvelRoom = {
  id: 'blackjack-room',
  bannerName: 'BLACKJACK · AVENGERS HALL',
  size: BLACKJACK_SIZE,
  theme: {
    floorColor: 0x11141b,
    wallColor: 0x11131a,
    ceilingColor: 0x0d1016,
    accentColor: 0xb99a64,
  },
  ...blackjackMovement,
  models: blackjackModels,
  interactables: blackjackInteractables,
  seats: blackjackSeats,
  lights: [
    { color: 0xffdfab, intensity: 200, distance: 30, pos: [0, 7, 4], castShadow: false },
    { color: 0x447dff, intensity: 180, distance: 22, pos: [-9, 5, 0] },
    { color: 0xff4250, intensity: 160, distance: 22, pos: [9, 5, 0] },
    { color: 0xffe9c2, intensity: 130, distance: 22, pos: [0, 4, -5] },
  ],
  buildInterior: buildBlackjackInterior,
  createRuntime: createBlackjackRuntime,
};

export const blackjackRoom = {
  ...blackjackMarvelRoom,
  bannerName: 'BLACKJACK · aGUCCIm POP-UP',
  size: { ...BLACKJACK_SIZE, height: 6.4 },
  spawnLookAt: [0, 1.6, -1.1],
  theme: {
    floorColor: 0x261813,
    wallColor: 0x50212b,
    ceilingColor: 0x311921,
    accentColor: 0xd2a269,
  },
  lights: [
    { color: 0xffdfbc, intensity: 145, distance: 24, pos: [0, 5, 4] },
    { color: 0xf2ba86, intensity: 115, distance: 22, pos: [0, 4.7, -7] },
    { color: 0xe7afca, intensity: 75, distance: 18, pos: [7, 4, 1] },
  ],
  models: blackjackModels
    .filter(({ file }) => !file.startsWith('blackjack/')
      && !['게임의자.glb', '벤치의자.glb', '노트든 서있는 여직원.glb'].includes(file))
    .map(model => {
      if (model === blackjackTableModels.table1) return { ...model, targetHeight: 1.15 };
      if (model === blackjackTableModels.chips2) return {
        ...model, pos: [0.73, 1.16, -0.19], snapBottomY: 1.16, targetHeight: 0.15,
      };
      if (model === blackjackDealerModels.dealer1) return {
        ...model, pos: [0, 1.14, -0.85], snapBottomY: 1.14, targetHeight: 1.0,
      };
      return model;
    }),
  buildInterior: buildBlackjackPopupInterior,
  seats: [],
  interactables: [
    ...blackjackInteractables.filter(({ id }) => id !== 'bj-reception')
      .map(zone => zone.id === 'blackjack' ? { ...zone, radius: 3.65 } : zone),
    ...productInteractables,
  ],
  resolveProductInteraction: resolveShelfProduct,
  createRuntime: withRoomGuide(({ group, camera }) => createBrandPopup(group, camera), {
    mountTutorial(host, switchTarget) {
      const app = createApp(BlackjackRoomTutorial, { switchTarget });
      app.mount(host);
      return () => app.unmount();
    },
  }),
};
