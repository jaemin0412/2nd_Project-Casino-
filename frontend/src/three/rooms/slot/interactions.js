import { slotMachineThemes } from '../../../games/slot/machineThemes.js';
import { slotMachineRows } from './models.js';

export const slotInteractables = [
  // The ID selects the game. Each cabinet in the same row shares that game ID.
  ...slotMachineRows.flatMap(({ id, chairX, facing, banks }) =>
    banks.flatMap((z) =>
      [-0.56, 0.56].map((offset) => ({
        id,
        name: slotMachineThemes[id].name,
        pos: [chairX + facing * 0.42, 0, z + offset],
        radius: 1.1,
      })))),
      {
    id: 'slot-coin-exchange',
    name: '칩 환전소',
    pos: [3.15, 0, 7.7],
    radius: 1.15,
  },
  { id: 'slot-vending', type: 'vending', name: '슬롯룸 자판기 이용', pos: [-3.15, 0, 7.5], radius: 1.45 },
  { id: 'lobby-room', type: 'portal', name: '메인 로비로 나가기', pos: [0, 0, 8.2], radius: 2.6 },
];
