import * as THREE from 'three';

function createCityNightTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#050816');
  sky.addColorStop(0.55, '#0f1c3a');
  sky.addColorStop(1, '#1e2c52');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 2048, 720);

  const horizon = ctx.createLinearGradient(0, 560, 0, 760);
  horizon.addColorStop(0, 'rgba(255, 196, 110, 0)');
  horizon.addColorStop(0.5, 'rgba(255, 196, 110, 0.25)');
  horizon.addColorStop(1, 'rgba(15, 23, 42, 0.95)');
  ctx.fillStyle = horizon;
  ctx.fillRect(0, 560, 2048, 200);

  const water = ctx.createLinearGradient(0, 720, 0, 1024);
  water.addColorStop(0, '#0a1226');
  water.addColorStop(1, '#040711');
  ctx.fillStyle = water;
  ctx.fillRect(0, 720, 2048, 304);

  const drawBuildings = (count, minH, maxH, baseColor, lightDensity) => {
    for (let i = 0; i < count; i++) {
      const bw = 42 + Math.random() * 90;
      const bh = minH + Math.random() * (maxH - minH);
      const bx = (i / count) * 2048 + (Math.random() - 0.5) * 40;
      const by = 720 - bh;

      ctx.fillStyle = baseColor;
      ctx.fillRect(bx, by, bw, bh);

      for (let wy = by + 12; wy < 710; wy += 14) {
        for (let wx = bx + 6; wx < bx + bw - 8; wx += 11) {
          if (Math.random() < lightDensity) {
            const palette = ['#fde68a', '#fef3c7', '#93c5fd', '#ffffff', '#fbbf24'];
            ctx.fillStyle = palette[Math.floor(Math.random() * palette.length)];
            ctx.fillRect(wx, wy, 5, 7);
          }
        }
      }

      if (bh > 320) {
        ctx.fillStyle = Math.random() > 0.5 ? '#38bdf8' : '#f43f5e';
        ctx.fillRect(bx + 4, by + 2, bw - 8, 4);
      }

      ctx.fillStyle = 'rgba(253, 224, 71, 0.08)';
      ctx.fillRect(bx + 8, 728, bw - 16, Math.min(220, bh * 0.45));
    }
  };

  drawBuildings(38, 120, 320, '#0c152b', 0.28);
  drawBuildings(28, 180, 470, '#070d1c', 0.42);

  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = Math.random() > 0.35 ? 'rgba(255, 220, 140, 0.75)' : 'rgba(248, 113, 113, 0.75)';
    ctx.fillRect(Math.random() * 2048, 712 + Math.random() * 14, 12 + Math.random() * 24, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function createWindowTableSet(x, z) {
  const set = new THREE.Group();
  set.position.set(x, 0, z);

  const marbleMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.15, metalness: 0.35 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4, metalness: 0.7 });
  const beigeMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.85 });
  const redCushionMat = new THREE.MeshStandardMaterial({ color: 0x881327, roughness: 0.8 });

  const top = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.9), marbleMat);
  top.position.y = 0.74;
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.72, 12), frameMat);
  leg.position.y = 0.36;
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.5), frameMat);
  base.position.y = 0.02;
  set.add(top, leg, base);

  const glassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, roughness: 0.1 });
  [-0.22, 0.22].forEach((gz) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.02, 0.11, 10), glassMat);
    cup.position.set(0.15, 0.87, gz);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 8), glassMat);
    stem.position.set(0.15, 0.8, gz);
    set.add(cup, stem);
  });

  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 1.5), beigeMat);
  bench.position.set(-0.85, 0.22, 0);
  const benchBack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.46, 1.5), beigeMat);
  benchBack.position.set(-1.1, 0.62, 0);
  set.add(bench, benchBack);

  [-0.45, 0, 0.45].forEach((cz, idx) => {
    const cushion = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.32, 0.34),
      idx % 2 === 0 ? redCushionMat : beigeMat
    );
    cushion.position.set(-0.96, 0.58, cz);
    cushion.rotation.z = -0.18;
    set.add(cushion);
  });

  return set;
}

function createPhotoZoneFloorStrip() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1024, 128);

  ctx.strokeStyle = 'rgba(253, 224, 71, 0.6)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 14, 1004, 100);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CASH-NO SKY OBSERVATORY · VIP PHOTO ZONE', 512, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 0.48),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.9 })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = Math.PI / 4;
  mesh.position.set(18.5, 0.025, 15.2);
  return mesh;
}

export function buildVipWindowView(group) {
  const viewGroup = new THREE.Group();
  viewGroup.name = 'vip-night-window-view';

  const nightTex = createCityNightTexture();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x0b0c10, metalness: 0.75, roughness: 0.3 });

  const wallX = 21.85;
  const rightWinW = 19.0;
  const winH = 7.2;
  const winCenterY = 4.2;

  const rightSkyPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(rightWinW, winH),
    new THREE.MeshBasicMaterial({ map: nightTex })
  );
  rightSkyPlane.position.set(wallX, winCenterY, 6.0);
  rightSkyPlane.rotation.y = -Math.PI / 2;
  viewGroup.add(rightSkyPlane);

  const rightTopBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, rightWinW + 0.2), frameMat);
  rightTopBar.position.set(wallX - 0.04, 7.8, 6.0);
  const rightBottomBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, rightWinW + 0.2), frameMat);
  rightBottomBar.position.set(wallX - 0.06, 0.31, 6.0);
  viewGroup.add(rightTopBar, rightBottomBar);

  for (let z = -3.5; z <= 15.6; z += 3.16) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.18, winH + 0.2, 0.14), frameMat);
    mullion.position.set(wallX - 0.04, winCenterY, z);
    viewGroup.add(mullion);
  }

  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff4d2 });
  [-1.0, 3.0, 7.0, 11.5].forEach((z) => {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), bulbMat);
    lamp.position.set(wallX - 0.75, 7.6, z);
    viewGroup.add(lamp);
  });

  viewGroup.add(createWindowTableSet(19.6, 1.8));
  viewGroup.add(createWindowTableSet(19.6, 4.4));
  viewGroup.add(createPhotoZoneFloorStrip());

  group.add(viewGroup);
}