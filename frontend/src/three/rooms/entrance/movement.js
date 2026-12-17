import { ELEVATOR_SPAWN_Z, ELEVATOR_THRESHOLD } from './rooftopElevator.js';

export const entranceMovement = {
  spawnPos: [0, 1.7, ELEVATOR_SPAWN_Z],
  spawnLookAt: [0, 1.98, ELEVATOR_THRESHOLD],
  introLookAt: [0, 3.03, ELEVATOR_THRESHOLD + .13],
  returnSpawns: {
    'lobby-room': { pos: [0, 1.7, -12.0], lookAt: [0, 1.7, 6.0] },
  },
};