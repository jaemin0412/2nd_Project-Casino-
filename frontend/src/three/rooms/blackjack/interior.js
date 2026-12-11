import * as T from 'three';
import { addFloorZoneCarpet } from '../../common/roomHelpers.js';
import { buildBlackjackPortals } from './portals.js';
import { buildBlackjackArchitecture, buildBlackjackReception, buildHeroStages } from './decor.js';
export function buildBlackjackInterior(group) {
  buildBlackjackArchitecture(group);
  addFloorZoneCarpet(group, {
    x: 0,
    z: 6.25,
    w: 2.8,
    d: 10.4,
    color: 0x711a2c,
    borderColor: 0xc7a86e,
    y: 0.008,
  });
  buildBlackjackReception(group);
  buildHeroStages(group);
  buildBlackjackPortals(group);
  const pod = new T.Group();
  pod.name = 'blackjack-dealer-pod';
  pod.position.set(0, 0, -0.68);
  const base = new T.Mesh(
    new T.CylinderGeometry(0.43, 0.36, 0.48, 48),
    new T.MeshStandardMaterial({ color: 0x12171c, metalness: 0.38, roughness: 0.4 }),
  );
  base.position.y = 0.94;
  pod.add(base);
  const rim = new T.Mesh(
    new T.TorusGeometry(0.43, 0.018, 8, 48),
    new T.MeshStandardMaterial({ color: 0xc7a86e, metalness: 0.7, roughness: 0.3 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.18;
  pod.add(rim);
  group.add(pod);
}
