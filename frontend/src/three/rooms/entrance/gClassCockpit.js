import * as T from 'three';

export function createGClassCockpit(host, video) {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  host.appendChild(renderer.domElement);

  const scene = new T.Scene();
  scene.background = new T.Color(0x090b0a);
  const camera = new T.PerspectiveCamera(53, 1, .04, 14);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  camera.position.set(-.44, 1.27, reducedMotion ? .67 : 1.45);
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
  const box = (size, position, material, parent) => mesh(new T.BoxGeometry(...size), material, position, parent);
  const ring = (radius, thickness, position, material, parent) =>
    mesh(new T.TorusGeometry(radius, thickness, 10, 40), material, position, parent);

  const texture = new T.VideoTexture(video);
  texture.colorSpace = T.SRGBColorSpace;
  const glassWidth = 2.62, glassHeight = 1.07;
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
  box([2.56, .018, .25], [0, .745, -.99], silver);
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

  const instruments = box([1.10, .25, .067], [-.34, .993, -1.32], dark);
  instruments.rotation.x = -.10;
  for (const x of [-.73, -.45]) {
    ring(.085, .005, [x, .99, -1.278], blue);
    const needle = box([.066, .006, .004], [x + .012, 1.002, -1.273], amber);
    needle.rotation.z = .65;
  }
  for (const x of [-.20, .43, .67, .91]) {
    ring(.043, .011, [x, .829, -.953], silver);
    box([.067, .01, .015], [x, .829, -.937], dark);
  }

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

  const lookAt = new T.Vector3(-.29, 1.36, -1.95);
  let desiredX = 0, desiredY = 0, frame, last = 0;
  const resize = () => {
    const width = host.clientWidth, height = host.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.fov = camera.aspect < 1.2 ? 64 : 53;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  function draw(now) {
    const dt = last ? Math.min((now - last) / 1000, .09) : .03;
    last = now;
    camera.position.z = T.MathUtils.damp(camera.position.z, .67, 6, dt);
    lookAt.x = T.MathUtils.damp(lookAt.x, -.29 + desiredX * .36, 7, dt);
    lookAt.y = T.MathUtils.damp(lookAt.y, 1.36 - desiredY * .20, 7, dt);
    camera.lookAt(lookAt);
    renderer.render(scene, camera);
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (!document.hidden && now - last >= 28) draw(now);
  }
  frame = requestAnimationFrame(tick);
  return {
    look(x, y) { if (!reducedMotion) { desiredX = x; desiredY = y; } },
    dispose() {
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
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
