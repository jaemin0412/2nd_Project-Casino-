import { bindRendererSettings, createFrameGate } from '../../../settings/graphics.js';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function createGClassCockpit(host, video) {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  host.appendChild(renderer.domElement);

  const scene = new T.Scene();
  scene.background = new T.Color(0x090b0a);
  const camera = new T.PerspectiveCamera(50, 1, .04, 14);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  camera.position.set(0, 1.51, reducedMotion ? .28 : 1.18);
  camera.lookAt(0, 1.51, -1.91);

  const environment = new RoomEnvironment();
  const pmrem = new T.PMREMGenerator(renderer);
  const reflection = pmrem.fromScene(environment, .05);
  scene.environment = reflection.texture;
  scene.environmentIntensity = .65;
  environment.dispose();
  pmrem.dispose();

  scene.add(new T.HemisphereLight(0xe7f3ff, 0x412b18, 1.7));
  const key = new T.DirectionalLight(0xffe0b3, 2.3);
  key.position.set(.8, 2.2, -1.3);
  scene.add(key);

  const leather = new T.MeshStandardMaterial({ color: 0x202421, roughness: .81 });
  const saddle = new T.MeshStandardMaterial({ color: 0x69462f, roughness: .72 });
  const silver = new T.MeshStandardMaterial({ color: 0x8c918e, metalness: .78, roughness: .31 });
  const dark = new T.MeshStandardMaterial({ color: 0x111514, roughness: .66 });
  const amber = new T.MeshBasicMaterial({ color: 0xc8985c });
  const blue = new T.MeshBasicMaterial({ color: 0x9ebdce });

  function mesh(geometry, material, position, parent = scene) {
    const object = new T.Mesh(geometry, material);
    object.position.set(...position);
    parent.add(object);
    return object;
  }
  const box = (size, position, material, parent) =>
    mesh(new RoundedBoxGeometry(...size, 3, Math.min(...size) * .42), material, position, parent);
  const ring = (radius, thickness, position, material, parent) =>
    mesh(new T.TorusGeometry(radius, thickness, 10, 40), material, position, parent);

  const texture = new T.VideoTexture(video);
  texture.colorSpace = T.SRGBColorSpace;
  const glassWidth = 2.62, glassHeight = 1.2;
  mesh(new T.PlaneGeometry(glassWidth, glassHeight), new T.MeshBasicMaterial({ map: texture, toneMapped: false }), [0, 1.51, -1.91]);
  function fitVideo() {
    if (!video.videoHeight) return;
    const ratio = video.videoWidth / video.videoHeight;
    const target = glassWidth / glassHeight;
    texture.repeat.set(Math.min(1, target / ratio), Math.min(1, ratio / target));
    texture.offset.set((1 - texture.repeat.x) / 2, (1 - texture.repeat.y) / 2);
  }
  video.addEventListener('loadedmetadata', fitVideo);
  fitVideo();

  box([2.83, .17, .47], [0, .9, -1.7], dark);
  box([2.68, .22, .64], [0, .81, -1.28], leather);
  box([2.68, .13, .38], [0, .66, -1.17], saddle);
  box([2.56, .026, .20], [0, .745, -.99], silver);
  box([2.45, .035, .10], [0, .78, -.98], dark);
  for (let i = -24; i <= 24; i++) {
    box([.028, .006, .004], [i * .046, .714, -.964], amber);
  }
  box([2.5, .009, .032], [0, .766, -1.006], amber);
  box([2.85, .16, 2.0], [0, 2.1, -1.00], leather);
  for (const sign of [-1, 1]) {
    const pillar = box([.15, 1.32, .21], [sign * 1.29, 1.52, -1.83], leather);
    pillar.rotation.z = sign * .12;
    box([.16, .48, 2.4], [sign * 1.35, .8, -.58], saddle);
    box([.18, .095, 2.4], [sign * 1.34, 1.03, -.59], dark);
    box([.23, .075, .53], [sign * 1.1, .9, -.48], leather);
  }
  box([.42, .34, 1.2], [.15, .52, -.3], saddle);
  box([.37, .06, .86], [.15, .72, -.32], dark);
  box([.32, .055, .085], [.87, .76, -.93], silver);

  const instruments = box([1.10, .22, .08], [-.28, .983, -1.32], dark);
  box([1.13, .032, .09], [-.28, .866, -1.32], silver);
  instruments.rotation.x = -.10;
  for (const x of [-.73, -.45]) {
    ring(.085, .005, [x, .99, -1.278], blue);
    const needle = box([.066, .006, .004], [x + .012, 1.002, -1.273], amber);
    needle.rotation.z = .65;
  }
  for (const x of [-1.02, -.18, .16, .99]) {
    const vent = new T.Group();
    vent.position.set(x, .822, -.951);
    scene.add(vent);
    mesh(new T.CircleGeometry(.055, 32), dark, [0, 0, 0], vent);
    ring(.054, .008, [0, 0, .012], silver, vent);
    ring(.036, .003, [0, 0, .014], silver, vent);
    for (let blade = 0; blade < 6; blade++) {
      const angle = blade * Math.PI / 3;
      const fin = box([.008, .03, .012], [Math.sin(angle) * .025, Math.cos(angle) * .025, .01], silver, vent);
      fin.rotation.z = -angle + .35;
    }
  }

  box([.31, .092, .15], [0, 2.076, -1.81], dark);
  box([.27, .062, .018], [0, 2.075, -1.726], silver);

  const wheel = new T.Group();
  wheel.position.set(-.44, .88, -.54);
  wheel.rotation.x = -.26;
  scene.add(wheel);
  ring(.24, .031, [0, 0, 0], leather, wheel);
  ring(.216, .007, [0, 0, .012], silver, wheel);
  box([.39, .044, .047], [0, -.045, 0], silver, wheel);
  box([.036, .19, .044], [0, -.102, 0], dark, wheel);
  mesh(new T.CircleGeometry(.079, 32), dark, [0, 0, .039], wheel);
  ring(.039, .003, [0, 0, .041], silver, wheel);
  for (let i = 0; i < 3; i++) {
    const arm = box([.003, .032, .003], [0, 0, .044], silver, wheel);
    const angle = i * 2 * Math.PI / 3;
    arm.rotation.z = angle;
    arm.position.x = -Math.sin(angle) * .015;
    arm.position.y = Math.cos(angle) * .015;
  }

  let frame, last = 0;
  const resize = () => {
    const width = host.clientWidth, height = host.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    const fitWidth = 2 * T.MathUtils.radToDeg(Math.atan(.66 / camera.aspect));
    camera.fov = Math.max(46, fitWidth);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  const stopGraphics = bindRendererSettings(renderer, renderer.getPixelRatio(), resize);
  const drawFrame = createFrameGate();
  function draw(now) {
    const dt = last ? Math.min((now - last) / 1000, .09) : .03;
    last = now;
    camera.position.z = T.MathUtils.damp(camera.position.z, .28, 6, dt);
    renderer.render(scene, camera);
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (!document.hidden && now - last >= 28 && drawFrame(now)) draw(now);
  }
  frame = requestAnimationFrame(tick);
  return {
    dispose() {
      stopGraphics();
      cancelAnimationFrame(frame);
      observer.disconnect();
      video.removeEventListener('loadedmetadata', fitVideo);
      const materials = new Set();
      scene.traverse(object => {
        object.geometry?.dispose();
        if (object.material) materials.add(object.material);
      });
      materials.forEach(material => material.dispose());
      texture.dispose();
      reflection.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
