import { entranceModels } from './models.js';
import { entranceMovement } from './movement.js';
import { entranceSeats } from './seats.js';
import { entranceInteractables } from './interactions.js';
import { buildEntranceInterior } from './interior.js';
import { createArrivalElevator, ELEVATOR_DEPTH_EXTENSION } from './rooftopElevator.js';
import { createFireBowlRuntime } from './fireBowlRuntime.js';
import { createGClassDigitalSign } from './gClassDigitalSign.js';

export const entranceRoom = {
  id: 'entrance-room',
  bannerName: 'CASH-NO GRAND CASINO · GRAND ENTRANCE',
  size: { width: 16, height: 7.5, depth: 30 },
  rearWalkExtension: ELEVATOR_DEPTH_EXTENSION,
  theme: {
    rearOpening: { width: 2.84, height: 3.25 },
    floorColor: 0x161114,
    wallColor: 0x120e11,
    ceilingColor: 0x0a080a,
    accentColor: 0xd4af37,
  },
  ...entranceMovement,
  models: entranceModels,
  interactables: entranceInteractables,
  seats: entranceSeats,
  lights: [
    { type: 'point', color: 0xffddaa, intensity: 82, distance: 26, pos: [0, 5.8, 9.0], castShadow: true },
    { type: 'point', color: 0xffd58a, intensity: 95, distance: 26, pos: [0, 5.8, 0.0] },
    { type: 'point', color: 0xffd58a, intensity: 90, distance: 24, pos: [0, 5.8, -9.0] },
    { type: 'point', color: 0xfde047, intensity: 55, distance: 16, pos: [0, 4.5, -13.2] },
  ],
  buildInterior: buildEntranceInterior,
  createRuntime(options) {
    const fire = createFireBowlRuntime(options);
    const gClassSign = createGClassDigitalSign(options.group);
    const elevator = createArrivalElevator(options.group, options.introArrival, options.openOnArrival);
    return {
      get inputBlocked() { return elevator.inputBlocked; },
      update(delta, context) {
        fire?.update(delta);
        gClassSign.update(delta, context.playerPosition);
        const followIndicator = options.introArrival && elevator.inputBlocked;
        elevator.update(delta, context.playerPosition);
        if (followIndicator) {
          const progress = elevator.arrivalLookProgress;
          const start = entranceMovement.introLookAt;
          const end = entranceMovement.spawnLookAt;
          options.camera.lookAt(0, start[1] + (end[1] - start[1]) * progress, end[2] + .13 * (1 - progress));
        }
      },
      constrainWalk(position, previousZ) { elevator.constrainWalk(position, previousZ); },
      setElevatorDepartureTime(time) { elevator.setDepartureTime(time); },
      dispose() { fire?.dispose(); gClassSign.dispose(); },
    };
  },
};