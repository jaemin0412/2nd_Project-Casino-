import { lobbyGameGuideZones, lobbyGamePortals } from './gameEntrances.js';

export const lobbyInteractables = [
  ...lobbyGamePortals,
  ...lobbyGameGuideZones,

  // 입구 통로 복귀 포탈
  { id: 'entrance-room', type: 'portal', name: '카지노 입구 통로', pos: [0, 0, 12.0], radius: 2.8 },

  // 자판기 & 당구대 상호작용
  { id: 'lobby-vending', type: 'vending', name: '로비 자판기 이용', pos: [-11.6, 0, -1.0], radius: 2.4 },
  { id: 'lobby-billiards', type: 'billiards', name: '로비 당구대 치기', pos: [-8.0, 0, 8.8], radius: 3.2 },
];
