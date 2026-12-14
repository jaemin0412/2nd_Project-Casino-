import * as THREE from 'three';
import { buildRoomShell, disposeRoomGroup } from './roomHelpers';
import { loadRoomModels } from './modelLoader';
import { collectRoomNpcs } from './npcMotion.js';
import { collectRoomColliders } from './collision.js';
import { enhanceRoomGraphics } from './graphicsEnhance.js';

export async function prepareRoomScene(room, renderer, onProgress) {
  const group = new THREE.Group();
  group.name = room.id;
  const walkable = [];
  const npcs = [];

  try {
    buildRoomShell(group, walkable, { ...room.size, ...(room.theme || {}) });

    for (const layout of room.lights || []) {
      const light = new THREE.PointLight(layout.color, layout.intensity, layout.distance || 24);
      light.position.set(...layout.pos);
      light.castShadow = Boolean(layout.castShadow);
      group.add(light);
    }

    room.buildInterior?.(group, walkable);
    await loadRoomModels(group, room.models || [], onProgress);
    collectRoomNpcs(group, npcs);
    const colliders = collectRoomColliders(group, walkable, room);
    enhanceRoomGraphics(group, renderer);
    return { group, walkable, npcs, colliders };
  } catch (error) {
    disposeRoomGroup(group);
    throw error;
  }
}
