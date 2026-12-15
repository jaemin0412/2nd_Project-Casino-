import { addFloorZoneCarpet, createZoneSign } from '../../common/roomHelpers';
import { WHEEL_NUMBERS, roulettePocketColor } from '../../../games/roulette/wheelNumbers.js';
import { createRouletteDealerPod } from '../../games/roulette/rouletteDealer.js';
import { createRouletteTable } from '../../games/roulette/rouletteTable.js';
import { ROOM_TABLE_SCALE, ROOM_TABLE_Y, ROOM_TABLE_Z } from './table.js';
import { buildRoulettePortals } from './portals.js';

export function buildRouletteInterior(group) {
    const sectors = WHEEL_NUMBERS.map((num) => ({ num, fill: roulettePocketColor(num) }));
    const { table, rotor } = createRouletteTable(sectors);
    table.name = 'roulette-live-table';
    rotor.name = 'roulette-live-rotor';
    table.scale.setScalar(ROOM_TABLE_SCALE);
    table.position.set(0, ROOM_TABLE_Y, ROOM_TABLE_Z);
    const pod = createRouletteDealerPod();
    table.add(pod);
    group.add(table);
    addFloorZoneCarpet(group, { x: 0, z: -1.0, w: 10.6, d: 8.4, color: 0x0f3b2c, borderColor: 0x34d399 });
    const sign = createZoneSign('ROULETTE ROOM', 'EUROPEAN SINGLE ZERO', '#6ee7b7', 4.4, 1.15);
    sign.position.set(0, 3.9, -9.75);
    group.add(sign);

    buildRoulettePortals(group);
  }
