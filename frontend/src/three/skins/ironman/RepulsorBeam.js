import * as THREE from 'three';

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  varying vec2 vUv;
  uniform float opacity;
  uniform float phase;
  void main() {
    float along = vUv.y;
    float taper = 0.68 + 0.32 * (1.0 - along);
    float radial = abs(vUv.x - 0.5) * 2.0 / taper;
    float core = exp(-radial * radial * 42.0);
    float halo = exp(-radial * radial * 5.5);
    float tip = 1.0 - smoothstep(0.58, 1.0, along);
    float pulse = 0.85 + 0.15 * sin(along * 40.0 - phase * 35.0);
    float a = (0.8 * core + 0.32 * halo) * tip * opacity * pulse;
    vec3 color = mix(vec3(0.05, 0.48, 1.0), vec3(0.92, 0.99, 1.0), core);
    gl_FragColor = vec4(color, a);
  }
`;

export class RepulsorBeam {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);
    this.material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader,
      uniforms: { opacity: { value: 1 }, phase: { value: 0 } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, toneMapped: false,
    });
    const geometry = new THREE.PlaneGeometry(0.36, 1);
    const planeA = new THREE.Mesh(geometry, this.material);
    const planeB = new THREE.Mesh(geometry, this.material);
    planeB.rotation.y = Math.PI / 2;
    this.group.add(planeA, planeB);
    this.flash = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8),
      new THREE.MeshBasicMaterial({
        color: 0xb8f4ff, transparent: true, depthWrite: false,
        blending: THREE.AdditiveBlending, toneMapped: false,
      }));
    this.flash.visible = false;
    scene.add(this.flash);
    this.direction = new THREE.Vector3();
    this.origin = new THREE.Vector3();
    this.axis = new THREE.Vector3(0, 1, 0);
    this.age = 0;
  }

  fire(origin, direction, distance = 5) {
    this.age = 0;
    this.origin.copy(origin);
    this.direction.copy(direction).normalize();
    this.distance = Math.max(0.15, Math.min(5, distance));
    this.group.visible = this.flash.visible = true;
    this.flash.position.copy(origin);
    this.group.quaternion.setFromUnitVectors(this.axis, this.direction);
    this.update(0);
  }

  update(delta) {
    if (!this.group.visible) return;
    this.age += delta;
    const duration = 0.65;
    if (this.age >= duration) { this.stop(); return; }
    const length = Math.min(this.distance, 0.1 + this.age * 30);
    this.group.position.copy(this.origin).addScaledVector(this.direction, length / 2);
    this.group.scale.set(1, length, 1);
    const fade = Math.pow(1 - this.age / duration, 1.4);
    this.material.uniforms.opacity.value = fade;
    this.material.uniforms.phase.value = this.age;
    this.flash.material.opacity = fade * 0.9;
    this.flash.scale.setScalar(0.65 + fade * 0.6);
  }

  stop() { this.group.visible = this.flash.visible = false; }

  dispose() {
    this.group.children[0].geometry.dispose();
    this.material.dispose();
    this.flash.geometry.dispose();
    this.flash.material.dispose();
    this.group.removeFromParent();
    this.flash.removeFromParent();
  }
}