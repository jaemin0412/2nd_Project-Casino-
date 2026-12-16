import * as THREE from 'three';
import { slotMachineThemes } from '../../../games/slot/machineThemes.js';
import { slotMachineRows } from './models.js';
import { createSlotReels } from './reelPresentation.js';
import { loadSlotLeverHand } from './leverHand.js';

function distanceToZone(point, pos) {
  return Math.hypot(point.x - pos[0], point.z - pos[2]);
}

function pickScreen(group, id, pos) {
  let closest;
  let distance = Infinity;
  group.updateMatrixWorld(true);
  group.traverse((node) => {
    if (node.userData.slotMachineId === id) {
      const point = node.getWorldPosition(new THREE.Vector3());
      const current = distanceToZone(point, pos);
      const display = node.getObjectByName('slot-live-display');
      if (display && current < distance) {
        distance = current;
        closest = {
          center: display.getWorldPosition(new THREE.Vector3()),
          rotation: display.getWorldQuaternion(new THREE.Quaternion()),
          width: .75, height: .88,
        };
      }
      return;
    }
    if (id !== 'slot-left-1' || !node.isInstancedMesh ||
        !/^strip1(?:_2)?_Mat_0$/i.test(node.userData.sourceNodeName ?? '')) return;
    node.geometry.computeBoundingBox();
    const matrix = new THREE.Matrix4();
    const bounds = new THREE.Box3();
    for (let i = 0; i < node.count; i++) {
      node.getMatrixAt(i, matrix);
      matrix.premultiply(node.matrixWorld);
      bounds.copy(node.geometry.boundingBox).applyMatrix4(matrix);
      const center = bounds.getCenter(new THREE.Vector3());
      const current = distanceToZone(center, pos);
      if (current >= distance) continue;
      center.x = bounds.max.x + .005;
      const size = bounds.getSize(new THREE.Vector3());
      const rotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
      distance = current;
      closest = { center, rotation, width: size.z, height: size.y };
    }
  });
  return closest;
}

function findLever(group, screen) {
  let best;
  let nearest = Infinity;
  const matrix = new THREE.Matrix4();
  const bounds = new THREE.Box3();
  group.traverse((node) => {
    if (!node.isInstancedMesh || !node.userData.sourceNodeName?.startsWith('slot-classic-lever-')) return;
    if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
    for (let index = 0; index < node.count; index++) {
      node.getMatrixAt(index, matrix);
      bounds.copy(node.geometry.boundingBox).applyMatrix4(matrix);
      const center = bounds.getCenter(new THREE.Vector3());
      const distance = Math.abs(center.z - screen.z) + Math.abs(center.x - screen.x);
      if (distance >= nearest) continue;
      nearest = distance;
      best = {
        mesh: node, index, base: matrix.clone(),
        pivot: center.clone().setY(bounds.min.y + .04),
        knob: center.clone().setY(bounds.max.y - .034),
      };
    }
  });
  return best;
}

function createLeverGlow(group) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const fade = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
  fade.addColorStop(0, '#ffe4a8a8');
  fade.addColorStop(.42, '#ffbe554f');
  fade.addColorStop(1, '#ffb34500');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
  glow.scale.setScalar(.23);
  group.add(glow);
  return glow;
}

export function createSlotPlayRuntime({ group, camera }) {
  let mount;
  let reels;
  let lever;
  let glow;
  let hand;
  let handSide;
  let handRequest = 0;
  let gripping = false;
  let firedByHand = false;
  let pull = 0;
  let pullTarget = 0;
  let spinKick = 0;
  let releaseTail = 0;
  let clock = 0;
  const leverTurn = new THREE.Matrix4();
  const leverMatrix = new THREE.Matrix4();
  const offset = new THREE.Vector3();
  const knob = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const leverOrientation = new THREE.Quaternion();

  function updateLever(dt) {
    if (!lever) return;
    spinKick = Math.max(0, spinKick - dt);
    releaseTail = Math.max(0, releaseTail - dt);
    const scriptedPull = spinKick > 0 ? Math.sin(spinKick / .46 * Math.PI) * .9 : 0;
    const target = releaseTail > 0 ? 1 : Math.max(pullTarget, scriptedPull);
    pull = THREE.MathUtils.damp(pull, target, 15, dt);
    leverTurn.makeRotationZ(-pull * .83);
    offset.copy(lever.pivot).applyMatrix4(leverTurn).negate().add(lever.pivot);
    offset.x += .16;
    leverTurn.setPosition(offset);
    leverMatrix.multiplyMatrices(leverTurn, lever.base);
    lever.mesh.setMatrixAt(lever.index, leverMatrix);
    lever.mesh.instanceMatrix.needsUpdate = true;
    knob.copy(lever.knob).applyMatrix4(leverTurn);
    glow.position.copy(knob);
    glow.position.x += .042;
    clock += dt;
    glow.material.opacity = .57 + Math.sin(clock * 3) * .14;
    hand?.update(knob, leverOrientation.setFromRotationMatrix(leverTurn), gripping || spinKick > 0 || releaseTail > 0, dt);
  }

  function setHandSide(side) {
    if (!lever || handSide === side) return;
    handSide = side;
    const request = ++handRequest;
    hand?.dispose();
    hand = null;
    loadSlotLeverHand(side, group, () => request === handRequest && Boolean(lever))
      .then((loaded) => { if (loaded) hand = loaded; })
      .catch((error) => { if (request === handRequest) console.warn('슬롯 손 모델을 불러오지 못했습니다.', error); });
  }

  function leaveSlot() {
    handRequest++;
    hand?.dispose();
    hand = null;
    handSide = null;
    gripping = firedByHand = false;
    if (lever) {
      lever.mesh.setMatrixAt(lever.index, lever.base);
      lever.mesh.instanceMatrix.needsUpdate = true;
      lever = null;
    }
    if (glow) {
      glow.removeFromParent();
      glow.material.map.dispose();
      glow.material.dispose();
      glow = null;
    }
    pull = pullTarget = spinKick = releaseTail = 0;
    reels?.dispose();
    reels = null;
    mount?.removeFromParent();
    mount = null;
  }

  return {
    seatSlot(id, pos) {
      const row = slotMachineRows.find((entry) => entry.id === id);
      if (!row) return null;
      const screen = pickScreen(group, id, pos ?? [row.chairX, 0, row.banks[0]]);
      if (!screen || screen.width <= 0 || screen.height <= 0) return null;
      leaveSlot();
      mount = new THREE.Group();
      mount.name = 'active-slot-reels';
      mount.userData.ignoreCollision = true;
      mount.position.copy(group.worldToLocal(screen.center.clone()));
      mount.quaternion.copy(group.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(screen.rotation));
      group.add(mount);
      const theme = slotMachineThemes[id];
      reels = createSlotReels(mount, {
        width: screen.width, height: screen.height,
        columns: theme.multiline || theme.holdSpin ? 5 : 3,
        accent: theme.accent,
      });
      if (row.classic) {
        lever = findLever(group, screen.center);
        if (lever) {
          glow = createLeverGlow(group);
          updateLever(0);
          setHandSide('right');
        }
      }
      const distance = row.classic ? 1.12 : 1.08;
      return {
        position: [screen.center.x + row.facing * distance, screen.center.y + .14, screen.center.z],
        lookAt: [screen.center.x, screen.center.y, screen.center.z],
      };
    },
    setLeverPull(input) {
      if (!lever || !input) return;
      if (input.side) setHandSide(input.side);
      gripping = Boolean(input.gripping);
      pullTarget = THREE.MathUtils.clamp(input.progress ?? 0, 0, 1);
      if (input.fire) {
        firedByHand = true;
        releaseTail = .23;
      }
    },
    leverScreen(rect) {
      if (!lever || !camera || !rect?.width || !rect.height) return null;
      camera.updateMatrixWorld();
      projected.copy(knob).project(camera);
      if (projected.z < -1 || projected.z > 1 || Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1) return null;
      const x = rect.left + (projected.x + 1) * rect.width / 2;
      const y = rect.top + (1 - projected.y) * rect.height / 2;
      return { x, y, left: x - 27, right: x + 27, top: y - 27, bottom: y + 27 };
    },
    startSlot() {
      spinKick = firedByHand ? 0 : .46;
      firedByHand = false;
      pullTarget = 0;
      reels?.start();
    },
    presentSlot(result) { return reels?.present(result); },
    cancelSlot() { reels?.cancel(); },
    leaveSlot,
    update(dt) { updateLever(dt); reels?.update(dt); },
    dispose: leaveSlot,
  };
}
