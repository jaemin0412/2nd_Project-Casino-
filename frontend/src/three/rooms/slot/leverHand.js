import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

function disposeHand(root) {
  root.traverse((node) => {
    if (!node.isMesh) return;
    node.geometry.dispose();
    node.skeleton?.dispose();
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials) {
      for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
      material.dispose();
    }
  });
}

export async function loadSlotLeverHand(side, parent, stillWanted) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const url = import.meta.env.BASE_URL + 'models/slot/' + side + '_hand_rigged.glb';
  const { scene, animations } = await loader.loadAsync(url);
  if (!stillWanted()) {
    disposeHand(scene);
    return null;
  }
  const suffix = side === 'left' ? '_L' : '_R';
  const wrist = scene.getObjectByName('wrist' + suffix);
  const palm = scene.getObjectByName('PalmAnchor' + suffix) ?? wrist;
  const middle = scene.getObjectByName('middle_mcp' + suffix);
  const index = scene.getObjectByName('index_mcp' + suffix);
  const pinky = scene.getObjectByName('pinky_mcp' + suffix);
  const gripClip = animations.find((clip) => clip.name === 'Slot_LeverGrip');
  if (!wrist || !middle || !index || !pinky || !gripClip) {
    disposeHand(scene);
    return null;
  }
  const anchor = new THREE.Group();
  anchor.userData.ignoreCollision = true;
  anchor.add(scene);
  scene.updateMatrixWorld(true);
  const at = (node) => node.getWorldPosition(new THREE.Vector3());
  const forward = at(middle).sub(at(wrist)).normalize();
  const across = at(pinky).sub(at(index));
  across.addScaledVector(forward, -across.dot(forward)).normalize();
  const sourceBasis = new THREE.Matrix4().makeBasis(across, forward, across.clone().cross(forward));
  const targetForward = new THREE.Vector3(-1, 0, 0);
  const targetAcross = new THREE.Vector3(0, 0, side === 'left' ? 1 : -1);
  const targetBasis = new THREE.Matrix4().makeBasis(targetAcross, targetForward, targetAcross.clone().cross(targetForward));
  scene.quaternion.setFromRotationMatrix(targetBasis.multiply(sourceBasis.invert()));
  const palmScale = .085 / Math.max(.01, at(middle).distanceTo(at(wrist)));
  scene.scale.multiplyScalar(palmScale);
  scene.updateMatrixWorld(true);
  scene.position.sub(at(palm));

  const bones = [];
  scene.traverse((node) => { if (node.isBone) bones.push(node); });
  const relaxed = bones.map((bone) => bone.quaternion.clone());
  const mixer = new THREE.AnimationMixer(scene);
  const action = mixer.clipAction(gripClip);
  action.play();
  mixer.setTime(gripClip.duration * .5);
  const clenched = bones.map((bone) => bone.quaternion.clone());
  mixer.stopAllAction();
  mixer.uncacheRoot(scene);
  bones.forEach((bone, index) => bone.quaternion.copy(relaxed[index]));
  parent.add(anchor);
  let blend = 0;

  return {
    update(knob, rotation, gripping, dt) {
      anchor.position.copy(knob);
      anchor.quaternion.copy(rotation);
      blend = THREE.MathUtils.damp(blend, gripping ? 1 : 0, 18, dt);
      bones.forEach((bone, index) => bone.quaternion.copy(relaxed[index]).slerp(clenched[index], blend));
    },
    dispose() {
      anchor.removeFromParent();
      disposeHand(scene);
    },
  };
}
