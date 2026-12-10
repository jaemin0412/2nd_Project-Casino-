import { slotMachineModels } from './machine.js';
import { slotFurnitureModels } from './furniture.js';
import { slotStaffModels } from './staff.js';
import { slotLightingModels } from './lighting.js';

const rightDecorations = [-5.8, 4.8];
const centerRows = [-4.5, -1.2, 2.1];

export const slotChairPlacements = [
  ...[slotMachineModels.machine1.pos[2], slotMachineModels.machine2.pos[2], ...rightDecorations]
    .flatMap((z) => [
      { pos: [-4.2, 0, z], rotY: -Math.PI / 2 },
      { pos: [4.2, 0, z], rotY: Math.PI / 2 },
    ]),
  ...centerRows.flatMap((z) => [
    { pos: [-2.15, 0, z], rotY: Math.PI / 2 },
    { pos: [2.15, 0, z], rotY: -Math.PI / 2 },
  ]),
];

export const slotDigitalPlacements = [
  slotMachineModels.machine3,
  slotMachineModels.machine4,
  ...rightDecorations.map((z) => ({ ...slotMachineModels.machine3, pos: [6.0, 0, z] })),
];

export const slotModels = [
    slotMachineModels.machine1,
    slotMachineModels.machine2,

    ...rightDecorations.map((z) => ({
      ...slotMachineModels.machine1, pos: [-6.0, 0, z], noCastShadow: true,
    })),

    // 중앙 기계는 등을 맞대고 양쪽 통로를 바라보도록 배치합니다.
    ...centerRows.flatMap((z) => [
      { ...slotMachineModels.machine3, pos: [-0.8, 0, z], noCastShadow: true },
      { ...slotMachineModels.machine1, pos: [0.8, 0, z], noCastShadow: true },
    ]),

    // 안쪽 휴식 & 음료 존
    slotFurnitureModels.item5,
    slotFurnitureModels.item6,
    slotFurnitureModels.item7,
    slotStaffModels.staff1,

    // 샹들리에 2기
    slotLightingModels.fixture1,
    slotLightingModels.fixture2,
  ];
