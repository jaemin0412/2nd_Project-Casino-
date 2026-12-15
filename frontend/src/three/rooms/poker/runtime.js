import * as T from 'three';
import { createPokerSpectatorScreen } from './spectatorScreen.js';
import { batchPokerDecor } from './batching.js';
import { DealerRig } from '../../common/DealerRig.js';
import { createPlayingCard, disposeCard } from '../../common/cards/playingCard.js';
export function createPokerRuntime({ group, camera, colliders }, { dice = false } = {}) {
  let time = 0,
    dead = false,
    angle = 0,
    hold = false;
  const door = group.getObjectByName('poker-secret-bookcase'),
    dealer = group.children.find(
      (o) =>
        o.userData.isCachedModel &&
        Math.abs(new T.Box3().setFromObject(o).getCenter(new T.Vector3()).x) < 0.7,
    ),
    record = group.getObjectByName('poker-lounge-record');
  const bounds = { minX: 0, maxX: 0, minZ: 0, maxZ: 0, minY: 0, maxY: 3.4 };
  if (door && colliders) colliders.staticBoxes.push(bounds);
  const targets = (phase, t) => ({
    Left: new T.Vector3(-0.15 - (phase === 'SHUFFLING' ? Math.sin(t * 5) * 0.055 : 0), 1.14, 0.9),
    Right: new T.Vector3(0.15 + (phase === 'SHUFFLING' ? Math.sin(t * 5) * 0.055 : 0), 1.14, 0.9),
  });
  const rig = dealer ? new DealerRig(dealer, targets) : null;
  const seatLights = [];
  group.traverse((o) => {
    if (o.name.endsWith('-light') && o.material?.color) seatLights.push(o);
  });
  batchPokerDecor(group);
  const spectator = dice ? null : createPokerSpectatorScreen(group);
  const packets = (dice ? [] : [-1, 1]).map((side) => {
    const packet = new T.Group();
    packet.position.set(side * 0.15, 1.08, 0.95);
    for (let i = 0; i < 4; i++) {
      const c = createPlayingCard('?');
      c.position.y = i * 0.006;
      packet.add(c);
    }
    group.add(packet);
    return packet;
  });
  return {
    interact(zone) {
      if (zone.type === 'secret-door') {
        hold = !hold;
        return hold
          ? '책장문을 열어 둡니다. 안쪽 비밀 라운지로 들어가세요.'
          : '책장문은 가까이 가면 열리고, 멀어지면 닫힙니다.';
      }
      return null;
    },
    update(dt, context = {}) {
      if (dead) return;
      time += Math.min(dt, 0.1);
      const player = context.playerPosition || camera.position;
      spectator?.update(player);
      if (door) {
        const distance = Math.hypot(player.x - 4, player.z + 5),
          opening = hold || distance < 2.35;
        const target = opening ? Math.PI * 0.49 : 0;
        angle = T.MathUtils.damp(angle, target, 4, dt);
        door.rotation.y = angle;
        door.updateMatrixWorld(true);
        const b = new T.Box3().setFromObject(door);
        Object.assign(bounds, { minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z });
      }
      const shuffle = !dice && time % 34 < 3.3;
      rig?.presence(true);
      rig?.update(shuffle ? 'SHUFFLING' : 'WAITING', time, dt);
      packets.forEach((p, i) => {
        p.visible = shuffle;
        if (shuffle) {
          p.position.x = (i ? 1 : -1) * (0.12 + Math.sin(time * 5) * 0.04);
          p.position.y = 1.1 + Math.sin(time * 6 + i) * 0.018;
          p.rotation.y = (i ? 1 : -1) * Math.sin(time * 3) * 0.16;
        }
      });
      if (record) record.rotation.y += dt * 0.35;
      seatLights.forEach((o) =>
        o.material.color.set(context.seatedZone?.id === o.name.slice(0, -6) ? 0xffdc88 : 0x8c713a),
      );
    },
    dispose() {
      dead = true;
      spectator?.dispose();
      for (const p of packets) {
        for (const c of [...p.children]) disposeCard(c);
        group.remove(p);
      }
      if (colliders) {
        const i = colliders.staticBoxes.indexOf(bounds);
        if (i >= 0) colliders.staticBoxes.splice(i, 1);
      }
    },
  };
}
