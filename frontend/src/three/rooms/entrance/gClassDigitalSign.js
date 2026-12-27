import * as THREE from 'three';

export function createGClassDigitalSign(room) {

  const group = new THREE.Group();
  group.name = 'GClassDigitalSign';

  // 사용자가 직접 측정한 설치 좌표
  group.position.set(-4.058, 0.025, 5.275);

  // 레드카펫 방향
  group.rotation.y = Math.PI / 2;
  group.scale.setScalar(2);

  const metal = new THREE.MeshStandardMaterial({
    color: 0x151515,
    metalness: 0.75,
    roughness: 0.28
  });

  const gold = new THREE.MeshStandardMaterial({
    color: 0xc8a45d,
    metalness: 0.85,
    roughness: 0.25
  });

  const led = new THREE.MeshStandardMaterial({
    color: 0xffd58a,
    emissive: 0xffbf55,
    emissiveIntensity: 1.2
  });

  function box(w, h, d, x, y, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      material
    );

    mesh.position.set(x, y, z);
    group.add(mesh);

    return mesh;
  }

  // 받침대
  box(0.65, 0.055, 0.36, 0, 0.028, 0, metal);
  box(0.61, 0.018, 0.32, 0, 0.064, 0, gold);

  // 기둥
  box(0.24, 0.42, 0.15, 0, 0.28, 0, metal);

  // 전광판 본체
  box(0.65, 1.12, 0.12, 0, 1.04, 0, metal);
  box(0.63, 1.10, 0.018, 0, 1.04, 0.065, gold);

  // LED 테두리
  box(0.012, 1.05, 0.012, -0.302, 1.04, 0.082, led);
  box(0.012, 1.05, 0.012, 0.302, 1.04, 0.082, led);
  box(0.61, 0.012, 0.012, 0, 1.57, 0.082, led);
  box(0.61, 0.012, 0.012, 0, 0.51, 0.082, led);

  // 디지털 화면
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;

  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);

  texture.colorSpace = THREE.SRGBColorSpace;

  const screenMaterial = new THREE.MeshBasicMaterial({
    map: texture,
    toneMapped: false
  });

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.58, 1.04),
    screenMaterial
  );

  screen.position.set(0, 1.04, 0.083);
  group.add(screen);

  function text(value, y, size, color, weight = 'normal') {
    ctx.font = `${weight} ${size}px Arial, sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(value, 256, y);
  }

  function drawScreen(near, phase) {

    const bg = ctx.createLinearGradient(0, 0, 0, 1024);
    bg.addColorStop(0, '#192129');
    bg.addColorStop(1, '#050709');

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 1024);

    ctx.strokeStyle = '#bda064';
    ctx.lineWidth = 3;
    ctx.strokeRect(15, 15, 482, 994);

    // 벤츠 엠블럼
    ctx.strokeStyle = '#eeeeee';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(256, 130, 65, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
      const angle = -Math.PI / 2 + i * Math.PI * 2 / 3;

      ctx.beginPath();
      ctx.moveTo(256, 130);
      ctx.lineTo(
        256 + Math.cos(angle) * 61,
        130 + Math.sin(angle) * 61
      );
      ctx.stroke();
    }

    text('Mercedes-Benz', 250, 40, '#ffffff');
    text('THE G-CLASS', 315, 29, '#d6b16b');

    ctx.fillStyle = '#9d8048';
    ctx.fillRect(65, 350, 382, 2);

    text(
      near ? '시승 가능합니다' : '시승해 보세요',
      440, 47, '#ffffff', 'bold'
    );

    text('G클래스 브랜드 영상 체험', 505, 27, '#bbbbbb');

    ctx.fillStyle = near ? '#e3bf79' : '#55452d';
    ctx.fillRect(48, 575, 416, 105);

    text(
      near ? 'E · 차량 탑승' : '차량으로 이동하세요',
      640, 34,
      near ? '#101010' : '#f2d59b',
      'bold'
    );

    // 차량 방향 화살표 순차 점등
    for (let i = 0; i < 3; i++) {
      const x = 315 - i * 58;

      ctx.globalAlpha = i === phase ? 1 : 0.25;
      ctx.strokeStyle = '#ffcf75';
      ctx.lineWidth = 9;

      ctx.beginPath();
      ctx.moveTo(x, 750);
      ctx.lineTo(x - 35, 785);
      ctx.lineTo(x, 820);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;

    text('CASH-NO', 920, 29, '#c8a45d');
    text('EXPERIENCE', 960, 20, '#a8946b');

    texture.needsUpdate = true;
  }

  room.add(group);

  let elapsed = 0;
  let previousPhase = -1;
  let previousNear = false;

  drawScreen(false, 0);

  return {

    update(delta, playerPosition) {

      elapsed += delta;

      // 골드 LED 밝기 변화
      led.emissiveIntensity =
        1.1 + Math.sin(elapsed * Math.PI * 2 / 3) * 0.35;

      // 기존 차량의 상호작용 범위 기준
      const near = playerPosition
        ? Math.hypot(
            playerPosition.x + 5.5,
            playerPosition.z - 7.6
          ) <= 3
        : false;

      const phase = Math.floor(elapsed * 3) % 3;

      // 화면이 바뀔 때만 텍스처 갱신
      if (near !== previousNear || phase !== previousPhase) {
        drawScreen(near, phase);
        previousNear = near;
        previousPhase = phase;
      }
    },

    dispose() {
      group.removeFromParent();

      group.traverse(object => {
        if (object.geometry) object.geometry.dispose();
      });

      texture.dispose();
      screenMaterial.dispose();
      metal.dispose();
      gold.dispose();
      led.dispose();
    }
  };
}