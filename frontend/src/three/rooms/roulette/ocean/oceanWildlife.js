import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { prepareSwimMorphs, applySwimPose } from './oceanMotion.js';

const ASSETS = ['shark', 'jellyfish', 'manta', 'squid', 'rock1', 'rock2', 'rock3', 'anglerfish', 'coral', 'submarine'];
const FORWARD = new THREE.Vector3(0, 0, 1);
const corrections = {
  shark: [0, Math.PI / 2, 0],
  squid: [0, Math.PI / 2, 0],
  manta: [Math.PI / 2, 0, 0],
};
const sizes = { shark: 9.6, jellyfish: 2.05, manta: 4.8, squid: 11.2, anglerfish: 1.65, submarine: 4.2 };
const speeds = { shark: 1.75, jellyfish: .32, manta: 1.05, squid: 1.25, anglerfish: .75, submarine: .9 };
const random = (min, max) => THREE.MathUtils.lerp(min, max, Math.random());

function disposeAssets(assets) {
  const geometry = new Set(), materials = new Set(), textures = new Set();
  for (const object of assets) {
    object.traverse(mesh => {
      if (mesh.geometry) geometry.add(mesh.geometry);
      for (const material of Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []) {
        materials.add(material);
        for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      }
    });
  }
  for (const g of geometry) g.dispose();
  for (const m of materials) m.dispose();
  for (const texture of textures) {
    texture.source?.data?.close?.();
    texture.dispose();
  }
}
function colorUnderwater(model, name) {
  model.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.castShadow = mesh.receiveShadow = false;
    for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (!mat) continue;
      mat.color?.multiply(new THREE.Color(name === 'jellyfish' ? 0xa0d9f7 : 0x91c4d5));
      if (mat.emissive) {
        mat.emissive.setHex(name === 'jellyfish' ? 0x258cbb : name === 'anglerfish' ? 0x132c3e : 0x163b4a);
        mat.emissiveIntensity = name === 'jellyfish' ? .72 : .28;
      }
      mat.fog = false;
    }
  });
}
function modelInstance(asset, name, scale) {
  const pivot = new THREE.Group();
  const model = asset.clone(true);
  model.position.set(0, 0, 0);
  // The Tripo files have different forward axes. Normalize orientation before measuring bounds.
  const oriented = new THREE.Group();
  oriented.rotation.set(...(corrections[name] || [0, 0, 0]));
  oriented.add(model);
  oriented.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(oriented);
  const dimensions = bounds.getSize(new THREE.Vector3());
  const ratio = scale / Math.max(.001, dimensions.x, dimensions.y, dimensions.z);
  oriented.position.copy(bounds.getCenter(new THREE.Vector3())).multiplyScalar(-ratio);
  oriented.scale.setScalar(ratio);
  pivot.add(oriented);
  const animated = [];
  oriented.traverse(mesh => { if (mesh.morphTargetInfluences?.length) animated.push(mesh); });
  return { pivot, oriented, dimensions: dimensions.multiplyScalar(ratio), animated };
}

function limitsFor(tank, dimensions, species) {
  const long = Math.max(dimensions.x, dimensions.y, dimensions.z);
  const vertical = species === 'jellyfish' ? dimensions.y : Math.max(dimensions.y, .55);
  const clearance = species === 'jellyfish' ? dimensions.z / 2 : Math.max(dimensions.z / 2, long * .43);
  return {
    minX: -tank.width / 2 + clearance + .4,
    maxX: tank.width / 2 - clearance - .4,
    minY: -tank.height / 2 + vertical / 2 + .25,
    maxY: tank.height / 2 - vertical / 2 - .20,
    minZ: -tank.depth + clearance + .5,
    maxZ: -clearance - .12,
    clearance,
  };
}
function newTarget(fish, impact = false) {
  const bounds = fish.limits;
  fish.target.set(
    impact ? THREE.MathUtils.clamp(fish.pivot.position.x + random(-1.5, 1.5), bounds.minX, bounds.maxX) : random(bounds.minX, bounds.maxX),
    random(bounds.minY, bounds.maxY),
    impact ? bounds.maxZ : random(bounds.minZ, bounds.maxZ - .4),
  );
  fish.approach = impact;
  fish.impactHold = 0;
}
function spawnCreature(asset, name, tank, index, initial, length = sizes[name]) {
  const { pivot, oriented, dimensions, animated } = modelInstance(asset, name, length);
  pivot.name = 'ocean-' + name + '-' + index;
  tank.group.add(pivot);
  const limits = limitsFor(tank, dimensions, name);
  pivot.position.set(
    THREE.MathUtils.clamp(initial[0], limits.minX, limits.maxX),
    THREE.MathUtils.clamp(initial[1], limits.minY, limits.maxY),
    THREE.MathUtils.clamp(initial[2], limits.minZ, limits.maxZ),
  );
  const fish = {
    name, tank, pivot, oriented, dimensions, animated, limits,
    target: new THREE.Vector3(), velocity: new THREE.Vector3(),
    direction: new THREE.Vector3(),
    age: 0, approach: false, impactHold: 0, nextImpact: random(12, 22) + index * 2,
    phase: random(0, 6), speed: speeds[name] * random(.8, 1.2),
  };
  newTarget(fish);
  // Start the large animals on a broadside pass so their size is visible from the entrance.
  if (name === 'shark' || name === 'squid') {
    fish.target.set(pivot.position.x < 0 ? limits.maxX : limits.minX, pivot.position.y, pivot.position.z);
  }
  fish.direction.copy(fish.target).sub(pivot.position).normalize();
  if (name !== 'jellyfish') pivot.quaternion.setFromUnitVectors(FORWARD, fish.direction);
  return fish;
}
function addDecoration(asset, name, tank, x, z, length, yaw) {
  const { pivot, dimensions } = modelInstance(asset, name, length);
  pivot.position.set(x, -tank.height / 2 - .08 + dimensions.y / 2, z);
  pivot.rotation.y = yaw;
  tank.group.add(pivot);
  return pivot;
}
export function createOceanWildlife(state, onImpact) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const assets = new Map();
  const fish = [];
  const nodes = [];
  const tanks = new Map(state.tanks.map(tank => [tank.id, tank]));
  let disposed = false;
  const ready = Promise.all(ASSETS.map(async name => {
    try {
      const { scene } = await loader.loadAsync('/models/roulette-ocean/' + name + '.glb');
      if (disposed) { disposeAssets([scene]); return; }
      prepareSwimMorphs(scene, name);
      colorUnderwater(scene, name);
      assets.set(name, scene);
    } catch (error) {
      if (!disposed) console.warn('심해 모델 로드 실패:', name, error);
    }
  })).then(() => {
    if (disposed) return;
    const spawn = (name, tankId, index, position, scale) => {
      if (!assets.has(name)) return;
      const creature = spawnCreature(assets.get(name), name, tanks.get(tankId), index, position, scale);
      fish.push(creature);
      nodes.push(creature.pivot);
    };
    spawn('shark', 'rear', 0, [-3.6, .7, -4.85]);
    spawn('shark', 'rear', 1, [4.8, 1.0, -11.0], 6.6);
    spawn('anglerfish', 'rear', 0, [-3.2, -1.35, -3.4]);
    spawn('submarine', 'rear', 0, [5.6, -1.35, -13.0]);
    for (let i = 0; i < 4; i++) spawn('jellyfish', 'left', i, [-6.6 + i * 4.1, i % 2 ? -.65 : 1.25, -2.0 - i * 1.5], 1.8 + i * .16);
    spawn('anglerfish', 'left', 1, [2.4, -1.2, -5.3]);
    spawn('manta', 'right', 0, [-4.8, .65, -4.8]);
    spawn('manta', 'right', 1, [4.3, 1.25, -9.5], 3.9);
    spawn('squid', 'overhead', 0, [-1.6, 0, -5.7]);
    spawn('squid', 'right', 1, [3.1, -.65, -7.0], 8.2);
    for (const id of ['rear', 'left', 'right']) {
      const tank = tanks.get(id);
      for (const [index, name] of ['rock1', 'rock2', 'rock3', 'coral'].entries()) {
        if (!assets.has(name)) continue;
        const x = (index - 1.5) * tank.width * .21;
        const z = -1.7 - (index % 2) * 1.5;
        nodes.push(addDecoration(assets.get(name), name, tank, x, z, name === 'coral' ? 2.1 : 2.6 + index * .25, index * 1.23));
        if (name === 'rock2' || name === 'rock3' || name === 'coral') {
          nodes.push(addDecoration(assets.get(name), name, tank, -x * .8, -tank.depth * .66, name === 'coral' ? 2.8 : 4.3, index * .86));
        }
      }
    }
  });
  const desired = new THREE.Vector3();
  const world = new THREE.Vector3();
  const yaw = new THREE.Quaternion();
  const rotationMatrix = new THREE.Matrix4();
  function keepBehindGlass(actor) {
    const { dimensions, name, pivot, tank, limits } = actor;
    const length = Math.max(dimensions.x, dimensions.y, dimensions.z);
    const halfX = dimensions.x * .5 + (name === 'shark' || name === 'squid' || name === 'anglerfish' || name === 'jellyfish' ? length * .12 : .04);
    const halfY = dimensions.y * .5 + (name === 'manta' || name === 'squid' ? length * .12 : .04);
    const halfZ = dimensions.z * .5 + (name === 'jellyfish' ? length * .14 : .04);
    const m = rotationMatrix.makeRotationFromQuaternion(pivot.quaternion).elements;
    const depthExtent = Math.abs(m[2]) * halfX + Math.abs(m[6]) * halfY + Math.abs(m[10]) * halfZ;
    const nearest = Math.min(limits.maxZ, -depthExtent - .08);
    const farthest = Math.max(limits.minZ, -tank.depth + depthExtent + .2);
    pivot.position.z = THREE.MathUtils.clamp(pivot.position.z, Math.min(farthest, nearest), nearest);
  }
  function update(dt) {
    for (const actor of fish) {
      const { pivot, oriented, limits, name } = actor;
      actor.age += dt;
      const jelly = name === 'jellyfish';
      const canImpact = name === 'shark' || name === 'manta' || name === 'anglerfish';
      if (canImpact && actor.age >= actor.nextImpact && !actor.approach) {
        newTarget(actor, true);
        actor.nextImpact = actor.age + random(24, 42);
      }
      desired.copy(actor.target).sub(pivot.position);
      const distance = desired.length();
      if (distance > .002) desired.normalize();
      const ease = Math.min(1, distance * 2 + .15);
      const directionScale = actor.approach ? 1.2 : ease;
      desired.multiplyScalar(actor.speed * directionScale);
      actor.velocity.lerp(desired, 1 - Math.exp(-dt * 2.1));
      if (actor.approach && distance < .23) {
        actor.impactHold += dt;
        const forward = FORWARD.clone().applyQuaternion(pivot.quaternion);
        if (forward.z > .52 || actor.impactHold > .45) {
          pivot.position.z = limits.maxZ;
          actor.tank.group.localToWorld(world.copy(pivot.position).setZ(0));
          onImpact(actor.tank, pivot.position.x, pivot.position.y, world);
          actor.velocity.multiplyScalar(-.45);
          newTarget(actor);
          actor.target.z = Math.min(-limits.clearance - 2, limits.minZ + 1.4);
          actor.nextImpact = actor.age + random(24, 42);
        }
      } else if (!actor.approach && distance < .27) {
        newTarget(actor);
      }
      pivot.position.addScaledVector(actor.velocity, dt);
      pivot.position.x = THREE.MathUtils.clamp(pivot.position.x, limits.minX, limits.maxX);
      pivot.position.y = THREE.MathUtils.clamp(pivot.position.y, limits.minY, limits.maxY);
      pivot.position.z = THREE.MathUtils.clamp(pivot.position.z, limits.minZ, limits.maxZ);
      if (!jelly && actor.velocity.lengthSq() > .001) {
        actor.direction.copy(actor.velocity).normalize();
        // Fish banking follows its travel direction. Keep the fins upright during turns.
        const heading = Math.atan2(actor.direction.x, actor.direction.z);
        const pitch = -Math.asin(THREE.MathUtils.clamp(actor.direction.y, -.75, .75));
        yaw.setFromEuler(new THREE.Euler(pitch, heading, Math.sin(actor.age * 1.5 + actor.phase) * .05, 'YXZ'));
        pivot.quaternion.slerp(yaw, 1 - Math.exp(-dt * 2.5));
      }
      keepBehindGlass(actor);
      applySwimPose(actor.animated, actor.age + actor.phase, name);
      if (jelly) {
        const pulse = 1 + Math.sin(actor.age * 1.3 + actor.phase) * .055;
        pivot.scale.set(pulse, 1 / Math.sqrt(pulse), pulse);
        pivot.rotation.y += dt * .15;
      }
    }
  }
  return {
    ready, fish,
    update,
    dispose() {
      disposed = true;
      for (const node of nodes) node.removeFromParent();
      disposeAssets(assets.values());
      assets.clear();
      fish.length = 0;
    },
  };
}

