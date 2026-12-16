import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const poses = [
  { right: [-.32, 1.13, .25], left: [.28, 1.10, -.08], head: -.13, stance: -.16 },
  { right: [-.14, 1.69, .18], left: [.31, 1.09, .10], head: .15, stance: .13 },
  { right: [-.12, 1.84, .06], left: [.25, 1.12, .13], head: .21, stance: -.10 },
  { right: [-.22, 1.25, .43], left: [.22, 1.25, .43], head: -.04, stance: 0 },
  { right: [-.12, 1.38, .35], left: [.12, 1.38, .35], head: -.07, stance: .06 },
];
const modelUrl = (import.meta.env?.BASE_URL ?? '/') + 'models/blackjack/mannequin-display.glb';
let asset;

function positionOf(node) {
  return node.getWorldPosition(new T.Vector3());
}

function aim(joint, child, target) {
  const origin = positionOf(joint);
  const from = positionOf(child).sub(origin).normalize();
  const to = target.clone().sub(origin).normalize();
  const turn = new T.Quaternion().setFromUnitVectors(from, to);
  turn.multiply(joint.getWorldQuaternion(new T.Quaternion()));
  turn.premultiply(joint.parent.getWorldQuaternion(new T.Quaternion()).invert());
  joint.quaternion.copy(turn);
  joint.updateMatrixWorld(true);
}

function positionArm(bones, side, target) {
  const upper = bones.get(side + 'Arm');
  const lower = bones.get(side + 'ForeArm');
  const hand = bones.get(side + 'Hand');
  const origin = positionOf(upper);
  const elbow = positionOf(lower);
  const wrist = positionOf(hand);
  const upperLength = origin.distanceTo(elbow);
  const forearmLength = elbow.distanceTo(wrist);
  const delta = target.clone().sub(origin);
  const length = T.MathUtils.clamp(delta.length(), Math.abs(upperLength - forearmLength) + .01, upperLength + forearmLength - .012);
  const direction = delta.normalize();
  const pole = new T.Vector3(side === 'Right' ? -.72 : .72, -.9, -.08);
  pole.addScaledVector(direction, -pole.dot(direction)).normalize();
  const along = (upperLength ** 2 - forearmLength ** 2 + length ** 2) / (2 * length);
  const bend = Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2));
  const elbowTarget = origin.clone().addScaledVector(direction, along).addScaledVector(pole, bend);
  aim(upper, lower, elbowTarget);
  aim(lower, hand, origin.addScaledVector(direction, length));
}

export function poseShowcaseMannequin(source, booth, index, geometry, material) {
  const pose = poses[index];
  const model = clone(source);
  model.name = 'posed-display-mannequin';
  const bones = new Map();
  model.traverse((node) => {
    if (node.name.startsWith('mixamorig')) bones.set(node.name.replace(/^mixamorig:?/, ''), node);
    if (node.isSkinnedMesh) {
      node.geometry = geometry;
      node.material = material;
      node.frustumCulled = false;
    }
  });
  const bounds = new T.Box3().setFromObject(model, true);
  const height = bounds.max.y - bounds.min.y;
  model.scale.setScalar(1.78 / height);
  model.rotation.y = pose.stance;
  model.updateMatrixWorld(true);
  bounds.setFromObject(model, true);
  const center = bounds.getCenter(new T.Vector3());
  model.position.set(-center.x, .27 - bounds.min.y, -center.z);
  // The model is posed in the same local coordinates as the display stand.
  bones.get('Head').rotateY(pose.head);
  model.updateMatrixWorld(true);
  positionArm(bones, 'Right', new T.Vector3(...pose.right));
  positionArm(bones, 'Left', new T.Vector3(...pose.left));

  const right = positionOf(bones.get('RightHand'));
  const left = positionOf(bones.get('LeftHand'));
  const product = booth.getObjectByName('showcase-product');
  if (index === 0) {
    product.position.copy(right).sub(new T.Vector3(-.26, 1.025, .39));
  } else if (index === 1) {
    const neck = positionOf(bones.get('Neck'));
    product.position.set(neck.x, neck.y - 1.67, neck.z + .12);
  } else if (index === 2) {
    const head = bones.get('Head');
    const anchor = positionOf(head).add(new T.Vector3(-.102, .035, -.012).applyQuaternion(head.getWorldQuaternion(new T.Quaternion())));
    product.position.copy(anchor).sub(new T.Vector3(-.116, 1.95, .064));
  } else {
    const hands = right.add(left).multiplyScalar(.5);
    product.position.copy(hands).sub(index === 3 ? new T.Vector3(0, 1.22, .48) : new T.Vector3(0, 1.43, .42));
    product.position.z += .045;
  }
  booth.add(model);
  return model;
}

export function startProductMannequins(room) {
  let stopped = false;
  const mannequins = [];
  asset ??= new GLTFLoader().loadAsync(modelUrl).catch((error) => {
    asset = null;
    throw error;
  });

  asset.then(({ scene }) => {
    if (stopped) return;
    const booths = poses.map((_, index) => room.getObjectByName('blackjack-product-' + index));
    if (!booths.every(Boolean)) return;
    let mesh;
    scene.traverse((node) => { if (node.isSkinnedMesh) mesh = node; });
    if (!mesh) return;
    // Five independent skeletons share one mesh and one material in each room.
    const geometry = mesh.geometry.clone();
    const material = mesh.material.clone();
    booths.forEach((booth, index) => mannequins.push(poseShowcaseMannequin(scene, booth, index, geometry, material)));
  }).catch((error) => {
    if (!stopped) console.warn('블랙잭 전시 마네킹을 불러오지 못했습니다.', error);
  });

  return () => {
    stopped = true;
    mannequins.forEach((model) => model.traverse((node) => node.skeleton?.dispose()));
  };
}
