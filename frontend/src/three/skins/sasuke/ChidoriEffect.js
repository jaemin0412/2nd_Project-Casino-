import { setMediaVolume } from "../../../settings/audioMixer.js";
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export class ChidoriEffect {
  constructor(scene, { sound = true } = {}) {
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);
    this.light = new THREE.PointLight(0x65aaff, 0, 2.5, 2);
    this.group.add(this.light);
    this.skill = sound ? new Audio('/audio/sfx/skill-sasuke.mp3') : null;
    this.electricity = sound ? new Audio('/audio/sfx/chidori-electricity.wav') : null;
    if (this.skill) setMediaVolume(this.skill, 0.72, 'character');
    if (this.electricity) setMediaVolume(this.electricity, 0.65, 'character');
    this.elapsed = Infinity;
    this.materials = [];
    this.disposed = false;
  }

  async load() {
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/models/skins/chidori.glb');
    this.model = gltf.scene;
    this.model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(this.model);
    const size = bounds.getSize(new THREE.Vector3());
    const scale = 0.58 / Math.max(size.x, size.y, size.z, 0.001);
    this.model.scale.multiplyScalar(scale);
    this.model.position.addScaledVector(bounds.getCenter(new THREE.Vector3()), -scale);
    const originals = new Set(), textures = new Set();
    const core = new THREE.MeshBasicMaterial({
      color: 0x90d9ff, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    this.materials.push(core);
    this.model.traverse(object => {
      if (!object.isMesh) return;
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        originals.add(material);
        for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      }
      object.material = core;
    });
    for (const material of originals) material.dispose();
    for (const texture of textures) { texture.source?.data?.close?.(); texture.dispose(); }
    if (this.disposed) { this.disposeModel(); return; }
    this.group.add(this.model);
  }

  fire() {
    this.elapsed = 0;
    this.group.visible = true;
    for (const audio of [this.skill, this.electricity].filter(Boolean)) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    }
  }

  update(delta, position) {
    if (!this.group.visible) return;
    this.elapsed += delta;
    if (this.elapsed >= 2) { this.stop(); return; }
    this.group.position.copy(position);
    const envelope = Math.min(1, this.elapsed / 0.08, (2 - this.elapsed) / 0.22);
    const pulse = 0.88 + 0.12 * Math.sin(this.elapsed * 38) + 0.08 * Math.sin(this.elapsed * 77);
    this.group.scale.setScalar(envelope * pulse);
    this.group.rotation.y += delta * 3;
    this.light.intensity = envelope * pulse * 4;
    for (const material of this.materials) {
      material.opacity = envelope * (0.55 + pulse * 0.4);
      material.color.setRGB(0.34 + pulse * 0.24, 0.67 + pulse * 0.18, 1);
    }
  }

  stop() {
    this.group.visible = false;
    this.light.intensity = 0;
    for (const audio of [this.skill, this.electricity].filter(Boolean)) { audio.pause(); audio.currentTime = 0; }
  }

  disposeModel() {
    const geometries = new Set(), textures = new Set();
    this.model?.traverse(object => { if (object.geometry) geometries.add(object.geometry); });
    for (const material of new Set(this.materials)) {
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      material.dispose();
    }
    for (const geometry of geometries) geometry.dispose();
    for (const texture of textures) { texture.source?.data?.close?.(); texture.dispose(); }
  }

  dispose() {
    this.disposed = true;
    this.stop();
    this.disposeModel();
    this.group.removeFromParent();
  }
}
