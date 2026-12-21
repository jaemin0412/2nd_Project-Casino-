export const SECRET_ROOMS = [
  { id: 'secret-jm-room', code: 'KEY_JM', initials: 'JM', portrait: 'lobby-developer-portrait-2', x: 8.65, color: 0xe9a443, model: 'ironman.glb', skin: 'IRONMAN' },
  { id: 'secret-js-room', code: 'KEY_JS', initials: 'JS', portrait: 'lobby-founder-portrait', x: 6.05, color: 0xa789ff, model: 'hulk.glb', skin: 'HULK', displayHeight: 3.2 },
  { id: 'secret-bg-room', code: 'KEY_BG', initials: 'BG', portrait: 'lobby-developer-portrait', x: 3.45, color: 0x61bbff, model: 'sasuke.glb', skin: 'SASUKE' },
];
export const secretReturnSpawns = Object.fromEntries(SECRET_ROOMS.map(room => [
  room.id, { pos: [room.x, 1.7, 9.5], lookAt: [room.x, 1.6, 7.5] },
]));
