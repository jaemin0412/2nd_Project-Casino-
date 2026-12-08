import { slotMachineModels } from './machine.js';
import { slotFurnitureModels } from './furniture.js';
import { slotStaffModels } from './staff.js';
import { slotLightingModels } from './lighting.js';

// Slot: 기존 models 값과 배열 순서를 그대로 보존합니다.
export const slotModels = [
    // 좌측 슬롯 머신 2기 + 의자
    slotMachineModels.machine1,
    slotMachineModels.machine2,
    slotFurnitureModels.item1,
    slotFurnitureModels.item2,

    // 우측 슬롯 머신 2기 + 의자
    slotMachineModels.machine3,
    slotMachineModels.machine4,
    slotFurnitureModels.item3,
    slotFurnitureModels.item4,

    // 안쪽 휴식 & 음료 존
    slotFurnitureModels.item5,
    slotFurnitureModels.item6,
    slotFurnitureModels.item7,
    slotStaffModels.staff1,

    // 샹들리에 2기
    slotLightingModels.fixture1,
    slotLightingModels.fixture2,
  ];
