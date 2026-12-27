import * as THREE from 'three';

const DOOR_Z = 11.9;
export const ELEVATOR_THRESHOLD = 15.08;
export const ELEVATOR_DEPTH_EXTENSION = { halfWidth: 1.36, maxZ: 17.05 };
export const ELEVATOR_SPAWN_Z = 16.66;
const FLOORS = [
  { name: '98', until: .95 },
  { name: '99', until: 1.85 },
  { name: '100', until: 2.8 },
  { name: 'ROOFTOP', until: 3.6 },
];
const OPEN_AT = FLOORS.at(-1).until;
const OPEN_SECONDS = 1.55;
const DOOR_CLEARANCE = .52;

// Keep the capsule on its original side while the elevator is closed.
export function constrainElevatorWalk(position, previousZ, passageOpen) {
  if (passageOpen) return;
  if (previousZ <= ELEVATOR_THRESHOLD) {
    position.z = Math.min(position.z, ELEVATOR_THRESHOLD - DOOR_CLEARANCE);
  } else {
    position.z = Math.max(position.z, ELEVATOR_THRESHOLD + DOOR_CLEARANCE);
  }
}

function addBox(group, material, size, position, decoration = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.userData.ignoreCollision = decoration;
  group.add(mesh);
  return mesh;
}

function makeIndicator() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 124;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const ctx = canvas.getContext('2d');
  function paint(floor) {
    ctx.fillStyle = '#0b0d0e';
    ctx.fillRect(0, 0, 512, 124);
    ctx.strokeStyle = '#9c7739';
    ctx.lineWidth = 4;
    ctx.strokeRect(7, 7, 498, 110);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e3c58a';
    ctx.font = '600 19px Georgia';
    ctx.fillText(floor === 'ROOFTOP' ? 'CASH-NO · CASINO' : '▲  CASH-NO', 256, 38);
    ctx.fillStyle = '#ffdea0';
    ctx.font = floor === 'ROOFTOP' ? '600 38px Georgia' : '600 52px Georgia';
    ctx.fillText(floor, 256, 91);
    texture.needsUpdate = true;
  }
  return { texture, paint };
}

export function addRooftopElevator(room) {
  const cabin = new THREE.Group();
  cabin.scale.set(.77, 1, .79);
  cabin.position.z = ELEVATOR_THRESHOLD - DOOR_Z * cabin.scale.z;
  room.add(cabin);
  const gold = new THREE.MeshStandardMaterial({ color: 0xc19b52, roughness: .3, metalness: .65 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0x71522e, roughness: .42, metalness: .52 });
  const black = new THREE.MeshStandardMaterial({ color: 0x211b1d, roughness: .46, metalness: .2 });
  const light = new THREE.MeshBasicMaterial({ color: 0xffdba4 });
  const doorHeight = 2.72;
  addBox(cabin, black, [3.72, 3.2, .16], [0, 1.6, 14.82]);
  addBox(cabin, black, [3.78, .16, 3.04], [0, 3.16, 13.37]);
  addBox(cabin, bronze, [3.75, .028, 2.85], [0, .015, 13.4]);
  addBox(cabin, light, [2.94, .018, .052], [0, 3.065, 12.18]);
  addBox(cabin, gold, [3.68, .25, .33], [0, 2.85, DOOR_Z]);
  addBox(cabin, black, [1.94, .47, .32], [0, 3.03, DOOR_Z]);
  addBox(cabin, gold, [3.4, .026, .15], [0, .026, DOOR_Z]);
  for (const side of [-1, 1]) {
    addBox(cabin, black, [.18, 3.14, 2.8], [side * 1.84, 1.57, 13.36], false);
    addBox(cabin, gold, [.20, 2.96, .34], [side * 1.74, 1.48, DOOR_Z]);
    addBox(cabin, bronze, [.05, 2.40, 2.52], [side * 1.73, 1.52, 13.38]);
    addBox(cabin, gold, [.065, .075, 2.26], [side * 1.70, .92, 13.38]);
    addBox(cabin, light, [.023, 2.43, .055], [side * 1.69, 1.52, 12.14]);
    for (let i = 0; i < 4; i++) {
      addBox(cabin, gold, [.032, 2.36, .023], [side * 1.69, 1.54, 12.52 + i * .49]);
    }
  }
  const panels = [-1, 1].map(side => {
    const leaf = new THREE.Group();
    leaf.position.set(side * .81, doorHeight / 2, DOOR_Z);
    leaf.userData.ignoreCollision = true;
    cabin.add(leaf);
    addBox(leaf, gold, [1.62, doorHeight, .125], [0, 0, 0]);
    for (const face of [-1, 1]) {
      addBox(leaf, bronze, [1.35, 2.43, .02], [0, 0, face * .07]);
      addBox(leaf, gold, [1.23, 2.3, .025], [0, 0, face * .083]);
      for (const rail of [-1, 1]) {
        addBox(leaf, bronze, [.019, 2.23, .011], [rail * .545, 0, face * .101]);
      }
    }
    return leaf;
  });

  const { texture, paint } = makeIndicator();
  const display = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, side: THREE.DoubleSide });
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(1.53, .37), display);
  inside.position.set(0, 3.03, DOOR_Z + .18);
  cabin.add(inside);
  const outside = inside.clone();
  outside.rotation.y = Math.PI;
  outside.position.z = DOOR_Z - .18;
  cabin.add(outside);
  const lamp = new THREE.PointLight(0xffdda7, 28, 6, 2);
  lamp.position.set(0, 2.84, 13.7);
  cabin.add(lamp);
  const callPanel = addBox(cabin, black, [.28, .43, .075], [2.04, 1.35, DOOR_Z - .19]);
  const callLamp = new THREE.Mesh(new THREE.CircleGeometry(.053, 24), light);
  callLamp.position.set(0, .033, -.04);
  callLamp.rotation.y = Math.PI;
  callPanel.add(callLamp);
  room.userData.arrivalElevator = { panels, paint };
}

export function createArrivalElevator(room, introArrival, openOnArrival = false) {
  const { panels, paint } = room.userData.arrivalElevator;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration = reduceMotion ? .2 : OPEN_SECONDS;
  let elapsed = introArrival ? 0 : OPEN_AT + duration;
  let shownFloor, departureTime;
  let arrivalPassage = Boolean(introArrival || openOnArrival);
  let openness = openOnArrival ? 1 : 0;
  function update(delta, playerPosition) {
    elapsed = Math.min(elapsed + delta, OPEN_AT + duration);
    const floor = FLOORS.find(item => elapsed < item.until)?.name ?? 'ROOFTOP';
    if (floor !== shownFloor) { paint(floor); shownFloor = floor; }
    if (departureTime !== undefined) {
      const open = THREE.MathUtils.smootherstep(departureTime, 0, duration);
      const close = THREE.MathUtils.smootherstep(departureTime, 3.25, 3.25 + duration);
      openness = open * (1 - close);
    } else if (elapsed < OPEN_AT + duration) {
      openness = THREE.MathUtils.smootherstep(elapsed, OPEN_AT, OPEN_AT + duration);
    } else {
      if (arrivalPassage && playerPosition && playerPosition.z <= ELEVATOR_THRESHOLD - DOOR_CLEARANCE) {
        arrivalPassage = false;
      }
      const desired = arrivalPassage ? 1 : 0;
      openness = THREE.MathUtils.damp(openness, desired, 5, delta);
    }
    panels.forEach((panel, index) => { panel.position.x = (index ? 1 : -1) * (.81 + openness * 1.64); });
  }
  update(0);
  return {
    get inputBlocked() { return elapsed < OPEN_AT + duration; },
    get arrivalLookProgress() {
      return THREE.MathUtils.smootherstep(elapsed, OPEN_AT, OPEN_AT + duration);
    },
    constrainWalk(position, previousZ) {
      constrainElevatorWalk(position, previousZ, arrivalPassage && openness >= .9);
    },
    setDepartureTime(time) { departureTime = time; },
    update,
  };
}

export function addEntranceRunner(group) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const dye = ctx.createLinearGradient(0, 0, 256, 0);
  dye.addColorStop(0, '#4f1021');
  dye.addColorStop(.5, '#821b37');
  dye.addColorStop(1, '#4f1021');
  ctx.fillStyle = dye;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 3) {
    ctx.fillStyle = i % 2 ? '#fff1' : '#0a001125';
    ctx.fillRect(0, i, 256, 1);
  }
  ctx.strokeStyle = '#e7b969';
  ctx.lineWidth = 2;
  for (const x of [8, 13, 243, 248]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke(); }
  ctx.strokeStyle = '#ca9a4660';
  for (const x of [32, 224]) {
    for (const y of [32, 96, 160, 224]) {
      ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x + 9, y); ctx.lineTo(x, y + 14); ctx.lineTo(x - 9, y); ctx.closePath(); ctx.stroke();
    }
  }
  ctx.strokeStyle = '#d7a15b66';
  ctx.beginPath(); ctx.ellipse(128, 128, 25, 38, 0, 0, 2 * Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(128, 103); ctx.lineTo(144, 128); ctx.lineTo(128, 153); ctx.lineTo(112, 128); ctx.closePath(); ctx.stroke();
  const weave = new THREE.CanvasTexture(canvas);
  weave.colorSpace = THREE.SRGBColorSpace;
  weave.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(1, 10);
  weave.anisotropy = 8;
  const runner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.42, 28.91),
    new THREE.MeshStandardMaterial({ map: weave, roughness: .94 }),
  );
  runner.rotation.x = -Math.PI / 2;
  runner.position.set(0, .026, .565);
  runner.receiveShadow = true;
  group.add(runner);
}
