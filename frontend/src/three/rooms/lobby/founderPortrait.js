import * as T from 'three';

/** Left of ENTRANCE when viewed from inside the lobby. No room layout changes. */
export function buildFounderPortrait(group, {
  x = 3.45,
  y = 2.25,
  image = '/images/founder/founder-portrait.png',
  title = 'FOUNDER',
  name = 'lobby-founder-portrait',
} = {}) {
  const root = new T.Group();
  root.name = name;
  root.position.set(x, y, 12.7);
  root.rotation.y = Math.PI;
  const gold = new T.MeshStandardMaterial({ color: 0xe7b94f, metalness: 0.92, roughness: 0.16 });
  const bright = new T.MeshStandardMaterial({
    color: 0xffdf8a,
    metalness: 0.8,
    roughness: 0.2,
    emissive: 0x6b4008,
    emissiveIntensity: 0.25,
  });
  const dark = new T.MeshStandardMaterial({ color: 0x211308, roughness: 0.55 });
  const box = (w, h, d, x, y, z, m) => {
    const o = new T.Mesh(new T.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    root.add(o);
    return o;
  };
  box(2.13, 2.59, 0.13, 0, 0, 0, dark);
  for (const [w, h, t, z, m] of [
    [2.15, 2.62, 0.12, 0.07, gold],
    [1.96, 2.43, 0.035, 0.15, bright],
    [1.86, 2.33, 0.05, 0.13, gold],
  ]) {
    box(w, t, 0.12, 0, (h - t) / 2, z, m);
    box(w, t, 0.12, 0, -(h - t) / 2, z, m);
    box(t, h, 0.12, -(w - t) / 2, 0, z, m);
    box(t, h, 0.12, (w - t) / 2, 0, z, m);
  }
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      const jewel = new T.Mesh(new T.OctahedronGeometry(0.085), bright);
      jewel.position.set(x * 0.995, y * 1.23, 0.19);
      jewel.rotation.z = Math.PI / 4;
      root.add(jewel);
    }
  const texture = new T.TextureLoader().load(image, () => {
    root.userData.photoLoaded = true;
  });
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const photo = new T.Mesh(
    new T.PlaneGeometry(1.76, 2.2),
    new T.MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
  photo.name = 'founder-original-photo';
  photo.position.z = 0.145;
  root.add(photo);
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 176;
  const c = canvas.getContext('2d'),
    gradient = c.createLinearGradient(0, 0, 768, 176);
  gradient.addColorStop(0, '#8c5815');
  gradient.addColorStop(0.45, '#ffe6a0');
  gradient.addColorStop(1, '#b47a26');
  c.fillStyle = gradient;
  c.fillRect(0, 0, 768, 176);
  c.strokeStyle = '#f8d882';
  c.lineWidth = 8;
  c.strokeRect(7, 7, 754, 162);
  c.textAlign = 'center';
  c.fillStyle = '#301b09';
  c.font = 'bold 68px Georgia';
  c.fillText(title, 384, 86);
  c.font = '23px Georgia';
  c.fillText('A U R E U M   G R A N D   C A S I N O', 384, 134);
  const labelTexture = new T.CanvasTexture(canvas);
  labelTexture.colorSpace = T.SRGBColorSpace;
  const label = new T.Mesh(
    new T.PlaneGeometry(1.5, 0.345),
    new T.MeshBasicMaterial({ map: labelTexture, toneMapped: false }),
  );
  label.position.set(0, -1.55, 0.12);
  root.add(label);
  const glint = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 } },
    vertexShader:
      'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `varying vec2 vUv;uniform float time;
      void main(){vec2 p=vUv-.5;float edge=step(.425,max(abs(p.x),abs(p.y)));
      float sweep=1.-smoothstep(.0,.045,abs(vUv.x+vUv.y*.35-(mod(time*.16,1.75)-.2)));
      float stars=0.;for(int i=0;i<4;i++){vec2 center=vec2(mod(float(i),2.)>.5?.965:.035,float(i)>1.5?.965:.035);vec2 d=abs(vUv-center);float flare=pow(max(0.,1.-min(d.x,d.y)/.007),3.)*max(0.,1.-length(d)/.055);stars+=flare*pow(.5+.5*sin(time*1.9+float(i)*2.),8.);}
      gl_FragColor=vec4(1.,.78,.3,edge*sweep*.65+stars*.9);}`,
  });
  const shimmer = new T.Mesh(new T.PlaneGeometry(2.18, 2.65), glint);
  shimmer.position.z = 0.26;
  shimmer.onBeforeRender = () => {
    glint.uniforms.time.value = performance.now() / 1000;
  };
  root.add(shimmer);
  const fill = new T.PointLight(0xffd281, 7, 4, 2);
  fill.position.set(0, 1.35, 0.65);
  root.add(fill);
  group.add(root);
  return root;
}
