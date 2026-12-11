import { BLACKJACK_HEROES as H } from './layout.js';
export const blackjackHeroModels = [
  {
    file: 'blackjack/ironman.glb',
    pos: [H.ironman.radius, H.ironman.height, 0],
    targetHeight: 2.55,
    noCastShadow: true,
  },
  { file: 'blackjack/strange.glb', pos: H.strange.position, targetHeight: 2.9, noCastShadow: true },
  {
    file: 'blackjack/hulk.glb',
    pos: H.hulk.position,
    rotY: H.hulk.yaw,
    targetHeight: H.hulk.height,
    snapBottomY: 0,
    noCastShadow: true,
  },
  {
    file: 'blackjack/thor.glb',
    pos: H.thor.position,
    rotY: H.thor.yaw,
    targetHeight: H.thor.height,
    snapBottomY: 0,
    noCastShadow: true,
  },
  {
    file: 'blackjack/breach.glb',
    pos: H.breach.position,
    rotY: Math.PI / 2,
    targetHeight: H.breach.height,
    noCastShadow: true,
  },
];
