import * as THREE from 'three';
import { slotMachineThemes } from '../../../games/slot/machineThemes.js';
import { createZoneSign } from '../../common/roomHelpers.js';
import { slotMachineRows } from './models.js';

export function addSlotMachineLights(group) {
  for (const { id, x, facing, signZ } of slotMachineRows) {
    const theme = slotMachineThemes[id];
    const sign = createZoneSign(theme.name, theme.label, theme.accent, 1.48, 0.45);
    sign.position.set(x, 2.73, signZ + 1.03);
    sign.rotation.y = Math.atan2(-x, 6.4 - sign.position.z);
    sign.material.toneMapped = false;

    const light = new THREE.SpotLight(theme.accent, 23, 4.8, Math.PI / 5, 0.66, 2);
    light.position.set(x + facing * 1.85, 2.93, signZ);
    light.target.position.set(x + facing * 0.25, 1.18, signZ);
    group.add(sign, light, light.target);
  }
}
