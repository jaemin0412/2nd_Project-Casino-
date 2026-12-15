import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { DealerRig } from '../../common/DealerRig.js';
import { WHEEL_X } from './rouletteTable.js';
import { disposeRouletteScene } from './createRouletteWheel.js';

export const RELEASE_ANGLE = -2.22;
export const DEALER_Z = -4.49;
export const DEALER_BODY_HEIGHT = 2.82;
export const DEALER_BODY_BOTTOM = 0.12;
const POD_BOTTOM = -2.57;
const POD_TOP = 0.32;
const POD_RADIUS = 1.24;

export function createRouletteDealerPod() {
  const pod = new THREE.Group();
  pod.name = 'roulette-dealer-pod';
  pod.position.z = DEALER_Z;
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(POD_RADIUS, 1.03, POD_TOP - POD_BOTTOM, 48, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x212e28, roughness: 0.58, metalness: 0.22, side: THREE.DoubleSide,
    }),
  );
  body.position.y = (POD_TOP + POD_BOTTOM) / 2;
  pod.add(body);
  const brass = new THREE.MeshStandardMaterial({ color: 0xba945b, roughness: 0.36, metalness: 0.67 });
  const trim = new THREE.BoxGeometry(0.034, 2.15, 0.05);
  for (let index = 0; index < 11; index++) {
    const angle = index * Math.PI * 2 / 11;
    const slat = new THREE.Mesh(trim, brass);
    slat.position.set(Math.sin(angle) * 1.138, -1.10, Math.cos(angle) * 1.138);
    slat.rotation.set(0, angle, 0, 'YXZ');
    slat.rotateX(-0.071);
    pod.add(slat);
  }
  for (const [radius, y] of [[1.04, POD_BOTTOM + 0.035], [POD_RADIUS, POD_TOP]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.035, 8, 48), brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    pod.add(ring);
  }
  return pod;
}
export const RELEASE_DURATION = 0.86;

export function createRouletteDealer(parent, isAlive = () => true) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  return loader.loadAsync('/models/' + encodeURIComponent('딜러누나.glb')).then(({ scene: model }) => {
    if (!isAlive()) {
      disposeRouletteScene(model);
      return null;
    }
    const bounds = new THREE.Box3().setFromObject(model);
    model.scale.setScalar(DEALER_BODY_HEIGHT / (bounds.max.y - bounds.min.y));
    model.updateMatrixWorld(true);
    bounds.setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    const pivot = new THREE.Group();
    pivot.position.set(0, DEALER_BODY_BOTTOM, DEALER_Z);
    model.position.set(-center.x, -bounds.min.y, -center.z);
    pivot.add(model);
    parent?.add(pivot);
    pivot.updateWorldMatrix(true, true);

    const rest = new THREE.Vector3(0.64, 0.80, DEALER_Z + 0.9);
    const release = new THREE.Vector3(
      WHEEL_X + Math.cos(RELEASE_ANGLE) * 2.33,
      0.205,
      Math.sin(RELEASE_ANGLE) * 2.33,
    );
    const reach = new THREE.Vector3();
    const support = new THREE.Vector3(-0.67, 0.61, DEALER_Z + 0.93);
    const rig = new DealerRig(model, (phase, time) => {
      const extending = phase === 'LAUNCH';
      const progress = THREE.MathUtils.smoothstep(time, 0.08, RELEASE_DURATION * 0.82);
      reach.copy(rest).lerp(release, extending ? progress : 0);
      if (extending) reach.y += Math.sin(progress * Math.PI) * 0.2;
      return parent
        ? { Left: parent.localToWorld(reach.clone()), Right: parent.localToWorld(support.clone()) }
        : { Left: reach, Right: support };
    });

    return {
      model: pivot,
      update(phase, elapsed, dt) {
        const lean = phase === 'LAUNCH' ? THREE.MathUtils.smoothstep(elapsed, 0, RELEASE_DURATION) * 0.23 : 0;
        pivot.rotation.x = THREE.MathUtils.damp(pivot.rotation.x, lean, 9, dt);
        pivot.updateMatrixWorld(true);
        rig.update(phase, elapsed, dt);
        const contact = rig.contact('Left');
        return contact && parent ? parent.worldToLocal(contact) : contact;
      },
    };
  });
}
