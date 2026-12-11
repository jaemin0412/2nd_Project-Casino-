import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
// Existing right-hand rig and MediaPipe retargeter from the hand-control study.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion();
const NAMES = [
  'wrist',
  'thumb_cmc',
  'thumb_mcp',
  'thumb_ip',
  'thumb_tip',
  'index_mcp',
  'index_pip',
  'index_dip',
  'index_tip',
  'middle_mcp',
  'middle_pip',
  'middle_dip',
  'middle_tip',
  'ring_mcp',
  'ring_pip',
  'ring_dip',
  'ring_tip',
  'pinky_mcp',
  'pinky_pip',
  'pinky_dip',
  'pinky_tip',
];
const CHAINS = [
  [1, 2, 3, 4],
  [5, 6, 7, 8],
  [9, 10, 11, 12],
  [13, 14, 15, 16],
  [17, 18, 19, 20],
];
const mat = (color, extra = {}) => {
  const { roughness, metalness, ...rest } = extra;
  return new T.MeshLambertMaterial({ color, ...rest });
};
function mesh(geo, material, position, parent) {
  const m = new T.Mesh(geo, material);
  m.position.copy(position);
  parent.add(m);
  return m;
}
function palmFrame(world) {
  if (!world || world.length !== 21) return null;
  const p = world.map((a) => V(-a.x, -a.y, a.z));
  const y = p[9].clone().sub(p[0]).normalize();
  const x = p[17].clone().sub(p[5]);
  x.addScaledVector(y, -x.dot(y)).normalize();
  const z = x.clone().cross(y).normalize();
  if (x.lengthSq() < 0.9 || z.lengthSq() < 0.9) return null;
  return { p, x, y, z, q: Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)) };
}

export class RightRig {
  palmOrientation(world) {
    return palmFrame(world)?.q || null;
  }
  async load(scene) {
    const gltf = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync('/models/right_hand_rigged.glb');
    this.root = gltf.scene;
    this.root.name = 'Player_RightHand_Only';
    scene.add(this.root);
    this.bones = NAMES.map((n) => this.root.getObjectByName(n + '_R'));
    this.root.updateMatrixWorld(true);
    this.rest = this.bones.map((b) => b.quaternion.clone());
    this.wristRest = this.bones[0].getWorldQuaternion(Q());
    this.forearmRest = [];
    this.root.traverse((o) => {
      if (o.isSkinnedMesh) {
        const source = o.material;
        o.castShadow = false;
        o.receiveShadow = false;
        o.frustumCulled = false;
        o.material = new T.MeshLambertMaterial({ map: source.map, color: source.color });
        source.dispose();
      }
    });
    // The source forearm ends at a cut mesh. A sleeve continues it below the camera.
    const forearm = this.root.getObjectByName('forearm_R');
    const sleeve = mesh(
      new T.CylinderGeometry(0.038, 0.057, 0.6, 40),
      mat('#161d1c', { roughness: 0.97 }),
      V(0, -0.283, 0),
      forearm,
    );
    sleeve.scale.z = 0.8;
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    const cuff = mesh(
      new T.CylinderGeometry(0.039, 0.039, 0.026, 40),
      mat('#27312c', { roughness: 0.95 }),
      V(0, 0.003, 0),
      forearm,
    );
    cuff.scale.z = 0.8;
    cuff.castShadow = true;
    this.index = this.root.getObjectByName('IndexContact_R') || this.bones[8];
    this.thumb = this.root.getObjectByName('ThumbContact_R') || this.bones[4];
    const mixer = new T.AnimationMixer(this.root);
    this.poses = { open: this.rest };
    for (const [key, name] of [
      ['relaxed', 'Hand_Relaxed'],
      ['pinch', 'Card_Pinch'],
      ['press', 'Slot_ButtonPress'],
    ]) {
      mixer.stopAllAction();
      const clip = gltf.animations.find((c) => c.name === name);
      mixer.clipAction(clip).play();
      mixer.setTime(clip.duration * 0.5);
      this.poses[key] = this.bones.map((b) => b.quaternion.clone());
    }
    mixer.stopAllAction();
    this.bones.forEach((b, i) => b.quaternion.copy(this.rest[i]));
    this.root.rotation.x = -Math.PI / 2;
    this.root.position.set(0.22, 0.1, 0.35);
    this.root.updateMatrixWorld(true);
    return this;
  }
  pose(name, alpha) {
    this.bones.forEach((b, i) => b.quaternion.slerp(this.poses[name][i], alpha));
  }
  cacheTracking(world) {
    const previous = this.bones.map((b) => b.quaternion.clone());
    this.track(world, 1);
    this.trackingPose = this.bones.map((b) => b.quaternion.clone());
    this.bones.forEach((b, i) => b.quaternion.copy(previous[i]));
  }
  blendTracking(alpha) {
    if (this.trackingPose)
      this.bones.forEach((b, i) => b.quaternion.slerp(this.trackingPose[i], alpha));
  }
  track(world, alpha) {
    const f = palmFrame(world);
    if (!f) return;
    const inverse = f.q.clone().invert();
    const rootQ = this.root.getWorldQuaternion(Q());
    const canonical = this.wristRest.clone();
    const dorsal = V(0, 0, 1).applyQuaternion(canonical).applyQuaternion(rootQ);
    this.bones[0].quaternion.slerp(this.rest[0], alpha);
    this.root.updateMatrixWorld(true);
    for (const chain of CHAINS)
      for (let k = 0; k < 3; k++) {
        const i = chain[k],
          next = chain[k + 1],
          bone = this.bones[i];
        const y = f.p[next]
          .clone()
          .sub(f.p[i])
          .normalize()
          .applyQuaternion(inverse)
          .applyQuaternion(canonical)
          .applyQuaternion(rootQ);
        if (y.lengthSq() < 0.9) continue;
        const z = dorsal.clone().addScaledVector(y, -dorsal.dot(y)).normalize();
        const x = y.clone().cross(z).normalize();
        const desired = Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
        const parent = bone.parent.getWorldQuaternion(Q()).invert();
        bone.quaternion.slerp(parent.multiply(desired), alpha);
        bone.updateMatrixWorld(true);
      }
  }
  contact(pinched) {
    const a = this.index.getWorldPosition(V());
    return pinched ? a.add(this.thumb.getWorldPosition(V())).multiplyScalar(0.5) : a;
  }
  dispose() {
    this.root.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        const materials = Array.isArray(o.material) ? o.material : [o.material];
        materials.forEach((m) => {
          for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
          m.dispose();
        });
      }
    });
  }
}
