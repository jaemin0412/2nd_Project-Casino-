import * as THREE from 'three';
import { slotMachineThemes } from '../../../games/slot/machineThemes.js';
import { createZoneSign } from '../../common/roomHelpers.js';
import { slotMachineRows } from './models.js';

export function addSlotMachineLights(group) {
  for (const { id, x, facing, signZ, banks} of slotMachineRows) {
    const theme = slotMachineThemes[id];
    const sign = createZoneSign(theme.name, theme.label, theme.accent, 1.48, 0.45);
    sign.position.set(x, 2.73, signZ + 1.03);
    sign.rotation.y = Math.atan2(-x, 6.4 - sign.position.z);
    sign.material.toneMapped = false;

        group.add(sign);

    const lightColor = new THREE.Color(0xfff0e0)
      .lerp(new THREE.Color(theme.accent), 0.18);

    for (const z of banks) {
      const light = new THREE.SpotLight(lightColor, 34, 3.8, Math.PI / 5, 0.65, 2);
      light.position.set(x + facing * 1.9, 2.65, z);
      light.target.position.set(x + facing * 0.35, 1.3, z);
      group.add(light, light.target);
    }
  }
}
