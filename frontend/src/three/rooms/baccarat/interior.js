import { addFloorZoneCarpet, createZoneSign } from '../../common/roomHelpers';
import { buildBaccaratPortals } from './portals.js';
import { buildDealerPod } from './dealerPod.js';
import { buildBaccaratReception } from './reception.js';
import {buildBaccaratLounge,buildBaccaratAttractions} from './lounge.js';
import { buildBaccaratTable } from './table.js';

export function buildBaccaratInterior(group) {
  addFloorZoneCarpet(group, { x: 0, z: -1, w: 7.2, d: 5.8, color: 0x173e30, borderColor: 0xd8bc72 });
  const sign = createZoneSign('BACCARAT SALON', 'PLAYER · BANKER · TIE', '#d8bc72', 4.4, 1.15);
  sign.position.set(0, 3.9, -7.75);
  group.add(sign);
  buildBaccaratTable(group);
  buildDealerPod(group);
  buildBaccaratReception(group);
  buildBaccaratPortals(group);
  group.userData.baccaratDecor={lounge:buildBaccaratLounge(group),attractions:buildBaccaratAttractions(group)};
}
