import { lobbyModels } from './models.js';
import { lobbyMovement } from './movement.js';
import { lobbySeats } from './seats.js';
import { lobbyInteractables } from './interactions.js';
import { buildLobbyInterior } from './interior.js';
import { createLobbyFountainRuntime } from './fountainEffects.js';
import { createLobbySecrets } from '../secret/lobbySecrets.js';
import { secretReturnSpawns } from '../secret/secretDefinitions.js';

export const lobbyRoom = {
  id: 'lobby-room',
  bannerName: 'CASH-NO CASINO · MAIN LOBBY',
  size: { width: 26, height: 8.2, depth: 26 },
  theme: {
    floorColor: 0x2a090d,
    wallColor: 0x171316,
    ceilingColor: 0x100d10,
    accentColor: 0xd4af37,
  },
  ...lobbyMovement,
  returnSpawns: { ...lobbyMovement.returnSpawns, ...secretReturnSpawns },
  models: lobbyModels,
  interactables: lobbyInteractables,
  seats: lobbySeats,
  lights: [
    { type: 'point', color: 0xffddaa, intensity: 95, distance: 32, pos: [0, 5.4, 3.2], castShadow: true },
    { type: 'point', color: 0xffddaa, intensity: 95, distance: 32, pos: [0, 5.4, -5.2] },
    { type: 'point', color: 0xc084fc, intensity: 45, distance: 18, pos: [-10.0, 3.8, -1.0] },
    { type: 'point', color: 0x34d399, intensity: 40, distance: 16, pos: [0, 3.8, -10.0] },
    { type: 'point', color: 0x60a5fa, intensity: 45, distance: 18, pos: [10.0, 3.8, -1.0] },
    { type: 'point', color: 0xfde047, intensity: 55, distance: 16, pos: [11.5, 4.6, 8.8] },
  ],
  buildInterior: buildLobbyInterior,
  createRuntime(options) {
    const fountain = createLobbyFountainRuntime(options);
    const secrets = createLobbySecrets(options);
    return {
      ...fountain,
      update(dt, context) { fountain.update(dt, context); secrets.update(dt, context); },
      constrainWalk: secrets.constrainWalk,
      interact: secrets.interact,
      resolveSecretInteraction: secrets.resolveInteraction,
      dispose() { secrets.dispose(); fountain.dispose(); },
    };
  },
};
