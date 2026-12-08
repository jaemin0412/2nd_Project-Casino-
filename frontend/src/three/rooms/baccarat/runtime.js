import * as THREE from 'three';
import { BACCARAT_LAYOUT } from './layout.js';
import { createBaccaratCard, disposeCard } from './cards.js';

const smooth = value => {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};

function readHands(result) {
  if (!result || !['PLAYER', 'BANKER', 'TIE'].includes(result.winner)) return null;
  const valid = cards => Array.isArray(cards) && cards.length >= 2 && cards.length <= 3
    && cards.every(code => typeof code === 'string' && /^[SHDC](A|[2-9]|10|J|Q|K)$/.test(code));
  if (!valid(result.playerCards) || !valid(result.bankerCards)) return null;
  return { player: result.playerCards, banker: result.bankerCards };
}

export function createBaccaratRuntime({ group, camera }) {
  const table = group.getObjectByName('baccarat-table');
  if (!table) throw new Error('바카라 3D 테이블이 없습니다.');

  const cards = [];
  const shoe = new THREE.Vector3(2.5, BACCARAT_LAYOUT.topY + 0.08, -0.8);
  const baseY = BACCARAT_LAYOUT.topY + 0.065;
  let dead = false;
  let activeView = false;
  let savedView = null;
  let pending = null;
  let preparing = false;
  let prepareTime = 0;

  // A small deck-shuffle prop, not an animation of the unrigged dealer's arms.
  const shuffle = new THREE.Group();
  const packs = [];
  for (let i = 0; i < 2; i++) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.055, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x74253b, roughness: 0.8 }),
    );
    shuffle.add(mesh); packs.push(mesh);
  }
  shuffle.position.set(0, baseY, 0.05);
  shuffle.visible = false;
  table.add(shuffle);

  function cancel() {
    if (pending) {
      const resolve = pending.resolve;
      pending = null;
      resolve(false);
    }
    preparing = false;
    shuffle.visible = false;
  }

  function clearCards() {
    cards.forEach(item => disposeCard(item.object));
    cards.length = 0;
  }

  function enter() {
    if (dead) return;
    if (!activeView) {
      savedView = {
        position: camera.position.clone(), quaternion: camera.quaternion.clone(), fov: camera.fov,
      };
    }
    activeView = true;
    camera.position.set(...BACCARAT_LAYOUT.camera);
    camera.lookAt(...BACCARAT_LAYOUT.lookAt);
    camera.fov = 52;
    camera.updateProjectionMatrix();
  }

  function leave() {
    cancel();
    clearCards();
    if (activeView && savedView) {
      camera.position.copy(savedView.position);
      camera.quaternion.copy(savedView.quaternion);
      camera.fov = savedView.fov;
      camera.updateProjectionMatrix();
    }
    activeView = false;
    savedView = null;
  }

  function prepare() {
    if (dead || !activeView) return;
    cancel();
    clearCards();
    preparing = true;
    prepareTime = 0;
    shuffle.visible = true;
  }

  function play(result) {
    if (dead || !activeView) return Promise.resolve(false);
    const hands = readHands(result);
    if (!hands) { cancel(); return Promise.resolve(false); }
    cancel();
    clearCards();
    // Visual order follows the casino's alternating Player/Banker deal.
    // The server's exact cards and outcome remain authoritative.
    for (let i = 0; i < 3; i++) {
      for (const side of ['player', 'banker']) {
        const code = hands[side][i];
        if (!code) continue;
        const object = createBaccaratCard(code);
        object.visible = false;
        table.add(object);
        cards.push({
          object,
          target: new THREE.Vector3((side === 'player' ? -0.98 : 0.45) + i * 0.35, baseY, 0.85),
          start: cards.length * 0.18,
        });
      }
    }
    return new Promise(resolve => {
      pending = { elapsed: 0, revealAt: (cards.length - 1) * 0.18 + 0.5, resolve };
    });
  }

  function update(delta) {
    if (dead) return;
    const dt = Math.min(Math.max(Number(delta) || 0, 0), 0.05);
    if (preparing) {
      prepareTime += dt;
      packs.forEach((pack, i) => {
        const direction = i ? 1 : -1;
        pack.position.set(direction * (0.12 + Math.sin(prepareTime * 5) * 0.1), i * 0.025, 0);
        pack.rotation.y = direction * Math.sin(prepareTime * 5) * 0.18;
      });
    }
    if (!pending) return;
    pending.elapsed += dt;
    const time = pending.elapsed;
    cards.forEach((card, i) => {
      const deal = smooth((time - card.start) / 0.42);
      card.object.visible = time >= card.start;
      card.object.position.lerpVectors(shoe, card.target, deal);
      card.object.position.y += Math.sin(deal * Math.PI) * 0.14;
      const reveal = smooth((time - pending.revealAt - i * 0.16) / 0.75);
      card.object.rotation.x = Math.PI * (1 - reveal);
      // A firm card turns at its own position; it does not become a cloth surface.
      card.object.position.y += Math.sin(reveal * Math.PI) * 0.09;
    });
    if (time >= pending.revealAt + (cards.length - 1) * 0.16 + 0.75) {
      const resolve = pending.resolve;
      pending = null;
      resolve(true);
    }
  }

  function dispose() {
    if (dead) return;
    // Restore the camera before room teardown, then let the scene own attached resources.
    leave();
    dead = true;
  }

  return { enter, leave, prepare, play, update, dispose, abort: cancel };
}
