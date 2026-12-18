import { createZoneSign } from '../../common/roomHelpers';
import { WHEEL_NUMBERS, roulettePocketColor } from '../../../games/roulette/wheelNumbers.js';
import { createRouletteDealerPod } from '../../games/roulette/rouletteDealer.js';
import { createRouletteTable } from '../../games/roulette/rouletteTable.js';
import { ROOM_TABLE_SCALE, ROOM_TABLE_Y, ROOM_TABLE_Z } from './table.js';
import { buildRoulettePortals } from './portals.js';
import { buildOceanInterior } from './ocean/oceanInterior.js';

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
    buildOceanInterior(group);
    const sign = createZoneSign('ABYSS ROULETTE', 'EUROPEAN SINGLE ZERO', '#a1dbe7', 4.7, 0.36);
    sign.position.set(0, 6.98, -9.53);
    group.add(sign);

    buildRoulettePortals(group);
  }
