import * as THREE from 'three';

const METAL = 0xb7a477;
function material(color, metalness = 0, roughness = .65) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness });
}
function box(parent, size, position, mat) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}
function ring(parent, radius, thickness, y, z, mat) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 8, 96), mat);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(0, y, z);
  parent.add(mesh);
  return mesh;
}
function hideShellSurfaces(group) {
  // The original room is exactly 20 x 20 x 7.2 m. Keep its floor, entrance, and collision limits.
  for (const node of group.children) {
    if (!node.isMesh || !node.geometry?.parameters) continue;
    const { width, height, depth } = node.geometry.parameters;
    const sideWall = height === 7.2 && width === .4 && depth === 20;
    const rearWall = height === 7.2 && width === 20 && depth === .4 && node.position.z < 0;
    const ceiling = width === 20 && height === .2 && depth === 20 && node.position.y > 7;
    const middleTrim = Math.abs(node.position.y - 7.2 * .52) < .01 &&
      ((width === 20 && node.position.z < 0) || (depth === 20 && Math.abs(node.position.x) > 9));
    if (sideWall || rearWall || ceiling || middleTrim) node.visible = false;
  }
}
function createTank(parent, spec, mats) {
  const { id, position, rotation, width, height, depth, overhead = false } = spec;
  const tank = new THREE.Group();
  tank.name = 'abyss-' + id;
  tank.position.set(...position);
  tank.rotation.set(...rotation);
  parent.add(tank);
  const { frame, glass, rim, wall } = mats;
  // A shared ocean surrounds the room; the windows reveal the same deep 3D space
  // at oblique angles instead of exposing the edge of a flat background.
  if (overhead) {
    const pane = new THREE.Mesh(new THREE.CircleGeometry(width / 2, 80), glass);
    pane.position.z = .02;
    pane.renderOrder = 8;
    tank.add(pane);
  } else {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), glass);
    pane.position.z = .025;
    pane.renderOrder = 8;
    tank.add(pane);
    for (const y of [-height / 2, height / 2]) {
      box(tank, [width + .24, .16, .22], [0, y, .10], frame);
      box(tank, [width, .032, .035], [0, y * .98, .23], rim);
    }
    for (const x of [-width / 2, width / 2]) box(tank, [.16, height, .22], [x, 0, .10], frame);
    const wallCenter = id === 'left' ? -position[2] : id === 'right' ? position[2] : 0;
    // The side windows are shifted towards the dealer; fill the remaining wall area.
    const leftEdge = -10 - wallCenter;
    const rightEdge = 10 - wallCenter;
    const leftWidth = -width / 2 - leftEdge;
    const rightWidth = rightEdge - width / 2;
    if (leftWidth > 0) box(tank, [leftWidth, 7.2, .3], [leftEdge + leftWidth / 2, -.18, .09], wall);
    if (rightWidth > 0) box(tank, [rightWidth, 7.2, .3], [rightEdge - rightWidth / 2, -.18, .09], wall);
    const bottomHeight = Math.max(.12, position[1] - height / 2);
    const topHeight = Math.max(.12, 7.2 - position[1] - height / 2);
    box(tank, [width, bottomHeight, .30], [0, -height / 2 - bottomHeight / 2, .09], wall);
    box(tank, [width, topHeight, .30], [0, height / 2 + topHeight / 2, .09], wall);
  }
  const waterLight = new THREE.PointLight(0x7bc8eb, overhead ? 48 : 72, 16, 2);
  waterLight.position.set(0, height / 2 + .5, -depth * .28);
  tank.add(waterLight);
  const rippleMaterial = new THREE.MeshBasicMaterial({ color: 0x85d5e9, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const ripple = new THREE.Mesh(new THREE.RingGeometry(.91, 1, 52), rippleMaterial);
  ripple.position.z = .06;
  ripple.visible = false;
  ripple.renderOrder = 9;
  tank.add(ripple);
  return { id, group: tank, width, height, depth, overhead, ripple, rippleAge: Infinity };
}

function createCaustics(parent) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.shadowColor = '#4bbbd3';
  ctx.shadowBlur = 3;
  ctx.lineWidth = 1.1;
  for (let row = 0; row < 14; row++) {
    ctx.strokeStyle = 'rgba(88,167,192,.12)';
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 3) {
      const y = row * 22 + Math.sin(x * .043 + row) * 10 + Math.sin(x * .11 - row) * 4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  const overlay = new THREE.Mesh(new THREE.PlaneGeometry(19.3, 19.3), new THREE.MeshBasicMaterial({
    map, transparent: true, opacity: .44, depthWrite: false,
  }));
  overlay.rotation.x = -Math.PI / 2;
  overlay.position.y = .044;
  overlay.renderOrder = 1;
  parent.add(overlay);
  return { map, overlay };
}

export function buildOceanInterior(group) {
  hideShellSurfaces(group);
  const parent = new THREE.Group();
  parent.name = 'roulette-ocean';
  parent.userData.ignoreCollision = true;
  group.add(parent);
  const frame = material(METAL, .74, .31);
  const wall = material(0x081b26, .35, .47);
  const texture = new THREE.TextureLoader().load('/images/roulette-ocean/ocean.jpg');
  texture.colorSpace = THREE.SRGBColorSpace;
  const backdrop = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false,
    uniforms: { oceanMap: { value: texture } },
    vertexShader: `
      varying vec3 waterDirection;
      void main() {
        waterDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D oceanMap;
      varying vec3 waterDirection;
      void main() {
        vec3 direction = normalize(waterDirection);
        float longitude = atan(direction.z, direction.x) / 6.2831853 + 0.5;
        float mirrored = 1.0 - abs(fract(longitude * 2.0) * 2.0 - 1.0);
        float height = clamp(0.64 + direction.y * 0.40, 0.0, 1.0);
        vec3 photo = texture2D(oceanMap, vec2(mirrored, height)).rgb;
        vec3 deep = mix(vec3(0.006, 0.027, 0.049), vec3(0.017, 0.20, 0.28), smoothstep(-0.5, 0.9, direction.y));
        float pole = smoothstep(0.70, 0.97, abs(direction.y));
        vec3 water = mix(photo * vec3(0.54, 0.77, 0.89), deep, pole);
        water *= mix(0.64, 1.0, smoothstep(-0.5, 0.35, direction.y));
        gl_FragColor = vec4(water, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  // disposeRoomGroup releases maps; expose this shader's texture through the same lifecycle.
  backdrop.map = texture;
  const ocean = new THREE.Mesh(new THREE.SphereGeometry(66, 64, 32), backdrop);
  ocean.position.y = 5;
  ocean.name = 'abyss-distant-ocean';
  parent.add(ocean);
  const seabedMaterial = new THREE.ShaderMaterial({
    toneMapped: false,
    vertexShader: `
      varying vec3 floorPosition;
      void main() {
        floorPosition = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 floorPosition;
      void main() {
        vec2 p = floorPosition.xz;
        float grain = sin(p.x * 9.5 + sin(p.y * 7.2)) * sin(p.y * 8.3 - p.x * 2.1);
        float ripples = sin(p.x * 2.1 + p.y * 3.7 + sin(p.x * .42) * 2.0);
        vec3 sand = vec3(.016, .043, .052) + (grain * .004 + ripples * .006);
        float distanceFade = smoothstep(12.0, 58.0, length(floorPosition - cameraPosition));
        vec3 farWater = vec3(.008, .086, .136);
        gl_FragColor = vec4(mix(sand, farWater, distanceFade), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const seabed = new THREE.Mesh(new THREE.PlaneGeometry(128, 128), seabedMaterial);
  seabed.rotation.x = -Math.PI / 2;
  seabed.position.y = -.14;
  parent.add(seabed);
  const glass = new THREE.MeshBasicMaterial({ color: 0x58b0cc, transparent: true, opacity: .06, depthWrite: false, side: THREE.DoubleSide });
  const rim = new THREE.MeshBasicMaterial({ color: 0x269bb6, toneMapped: false });
  const mats = { frame, wall, glass, rim };
  const tanks = [
    createTank(parent, { id: 'rear', position: [0, 3.6, -9.88], rotation: [0, 0, 0], width: 19.48, height: 6.82, depth: 20 }, mats),
    createTank(parent, { id: 'left', position: [-9.88, 3.6, 0], rotation: [0, Math.PI / 2, 0], width: 19.48, height: 6.82, depth: 17 }, mats),
    createTank(parent, { id: 'right', position: [9.88, 3.6, 0], rotation: [0, -Math.PI / 2, 0], width: 19.48, height: 6.82, depth: 17 }, mats),
    createTank(parent, { id: 'overhead', position: [0, 7.17, -1], rotation: [Math.PI / 2, 0, 0], width: 15.2, height: 15.2, depth: 16, overhead: true }, mats),
  ];
  // A few distant particles and soft shafts of light add parallax without a post-processing pass.
  const particleCanvas = document.createElement('canvas');
  particleCanvas.width = particleCanvas.height = 32;
  const particleContext = particleCanvas.getContext('2d');
  const particleGradient = particleContext.createRadialGradient(16, 16, 0, 16, 16, 16);
  particleGradient.addColorStop(0, 'rgba(200,239,248,.8)');
  particleGradient.addColorStop(1, 'rgba(200,239,248,0)');
  particleContext.fillStyle = particleGradient;
  particleContext.fillRect(0, 0, 32, 32);
  const particleTexture = new THREE.CanvasTexture(particleCanvas);
  const particleMaterial = new THREE.PointsMaterial({
    color: 0x99d7e2, map: particleTexture, transparent: true, opacity: .42, size: .085, depthWrite: false, sizeAttenuation: true,
  });
  const rayCanvas = document.createElement('canvas');
  rayCanvas.width = 64; rayCanvas.height = 256;
  const rayContext = rayCanvas.getContext('2d');
  const rayGradient = rayContext.createLinearGradient(0, 0, 64, 0);
  rayGradient.addColorStop(0, 'rgba(100,195,230,0)');
  rayGradient.addColorStop(.48, 'rgba(100,195,230,.12)');
  rayGradient.addColorStop(1, 'rgba(100,195,230,0)');
  rayContext.fillStyle = rayGradient;
  rayContext.fillRect(0, 0, 64, 256);
  rayContext.globalCompositeOperation = 'destination-in';
  const verticalFade = rayContext.createLinearGradient(0, 0, 0, 256);
  verticalFade.addColorStop(0, 'rgba(255,255,255,0)');
  verticalFade.addColorStop(.20, 'rgba(255,255,255,1)');
  verticalFade.addColorStop(1, 'rgba(255,255,255,0)');
  rayContext.fillStyle = verticalFade;
  rayContext.fillRect(0, 0, 64, 256);
  const rayMap = new THREE.CanvasTexture(rayCanvas);
  const rayMaterial = new THREE.MeshBasicMaterial({
    map: rayMap, transparent: true, opacity: .50, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  const particles = [];
  for (const tank of tanks) {
    const positions = new Float32Array(180 * 3);
    for (let i = 0; i < 180; i++) {
      positions[i * 3] = (Math.random() - .5) * tank.width;
      positions[i * 3 + 1] = (Math.random() - .5) * tank.height;
      positions[i * 3 + 2] = -.75 - Math.random() * (tank.depth - .8);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(geometry, particleMaterial);
    tank.group.add(points);
    particles.push(points);
    if (!tank.overhead) for (let i = 0; i < 3; i++) {
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(.9 + i * .40, tank.height + 2), rayMaterial);
      shaft.position.set((i - 1) * tank.width * .29, .35, -tank.depth * .50);
      shaft.rotation.z = -.17 + i * .12;
      tank.group.add(shaft);
    }
  }
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-10, -10); roofShape.lineTo(10, -10); roofShape.lineTo(10, 10); roofShape.lineTo(-10, 10); roofShape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, -1, 7.60, 0, Math.PI * 2, true);
  roofShape.holes.push(hole);
  const roof = new THREE.Mesh(new THREE.ShapeGeometry(roofShape, 80), wall);
  roof.rotation.x = Math.PI / 2;
  roof.position.y = 7.19;
  parent.add(roof);
  ring(parent, 7.64, .075, 7.08, -1, frame);
  ring(parent, 7.79, .032, 7.04, -1, rim);
  ring(parent, 8.06, .048, 7.04, -1, frame);
  const carpet = new THREE.Mesh(new THREE.CircleGeometry(5.15, 88), material(0x073039));
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, .018, -1);
  parent.add(carpet);
  ring(parent, 5.12, .025, .035, -1, frame);
  ring(parent, 4.88, .025, .035, -1, frame);
  const caustics = createCaustics(parent);
  const state = { parent, tanks, caustics, particles };
  group.userData.rouletteOcean = state;
  return state;
}

