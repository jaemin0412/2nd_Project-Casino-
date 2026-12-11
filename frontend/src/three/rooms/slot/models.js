import { slotMachineModels } from './machine.js';
import { slotFurnitureModels } from './furniture.js';
import { slotStaffModels } from './staff.js';
import { slotLightingModels } from './lighting.js';

const wallBanks = [-5.8, -2.6, 1.6, 4.8];
const centerBanks = [-4.5, -1.2, 2.1];

export const slotMachineRows = [
  { id: 'slot-left-1', x: -6, chairX: -4.55, facing: 1, banks: wallBanks, signZ: 1.6, classic: true },
  { id: 'slot-right-1', x: -0.8, chairX: -2, facing: -1, banks: centerBanks, signZ: 2.1 },
  { id: 'slot-right-2', x: 0.8, chairX: 2, facing: 1, banks: centerBanks, signZ: 2.1 },
  { id: 'slot-right-3', x: 6, chairX: 4.55, facing: -1, banks: wallBanks, signZ: 1.6 },
];

export const slotChairPlacements = slotMachineRows.flatMap(({ chairX, facing, banks }) =>
  banks.map((z) => ({ pos: [chairX, 0, z], rotY: -facing * Math.PI / 2 })));

export const slotDigitalPlacements = slotMachineRows.filter((row) => !row.classic)
  .flatMap(({ id, x, facing, banks }) =>
    banks.map((z) => ({ id, pos: [x, 0, z], rotY: facing * Math.PI / 2 })));

const classicRow = slotMachineRows[0];

export const slotModels = [
  ...classicRow.banks.map((z) => ({
    ...slotMachineModels.machine1,
    pos: [classicRow.x, 0, z],
  })),

  slotFurnitureModels.item5,
  slotFurnitureModels.item6,
  slotFurnitureModels.item7,
  slotStaffModels.staff1,

  slotLightingModels.fixture1,
  slotLightingModels.fixture2,
];
