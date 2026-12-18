import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const ROOT = import.meta.env.BASE_URL + 'brands/aguccim/materials/';
const rotation = Math.PI / 2;

export function createLuxuryMaterials() {
  const loader = new T.TextureLoader();
  function texture(name, color = false) {
    const map = loader.load(ROOT + name + '.jpg');
    map.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace;
    map.anisotropy = 4;
    return map;
  }
  function pbr(name, settings) {
    return new T.MeshPhysicalMaterial({
      map: texture(name + '-color', true),
      normalMap: texture(name + '-normal'),
      roughnessMap: texture(name + '-roughness'),
      aoMap: texture(name + '-ao'),
      aoMapIntensity: .32,
      envMapIntensity: 1.1,
      ...settings,
    });
  }
  const gold = new T.MeshStandardMaterial({ color: 0xc5a268, metalness: .95, roughness: .28, envMapIntensity: 1.5 });
  return {
    leather: pbr('leather', { color: 0x582619, roughness: .98, metalness: 0, normalScale: new T.Vector2(.35,.35), clearcoat: .035 }),
    piping: new T.MeshStandardMaterial({ color: 0x461f1d, roughness: .7 }),
    thread: new T.MeshStandardMaterial({ color: 0xc18e65, roughness: .82 }),
    gold,
    silk: pbr('silk', { roughness: .58, metalness: .04, sheen: .75, sheenColor: new T.Color(0xffe3bc), sheenRoughness: .3, side: T.DoubleSide, vertexColors: true }),
    ceramic: pbr('ceramic', { color: 0x37261e, roughness: .6, metalness: .03, clearcoat: .88, clearcoatRoughness: .19 }),
    pearl: new T.MeshPhysicalMaterial({ color: 0xffedcf, roughness: .24, clearcoat: .55, iridescence: .22 }),
    glass: new T.MeshPhysicalMaterial({ color: 0xa85f2b, transparent: true, opacity: .64, roughness: .15, metalness: .08, clearcoat: .9, side: T.DoubleSide, depthWrite: false }),
    wax: new T.MeshStandardMaterial({ color: 0xf6d5a0, roughness: .59 }),
    wick: new T.MeshStandardMaterial({ color: 0x34302d, roughness: 1 }),
    display: new T.MeshStandardMaterial({ color: 0x291e1b, roughness: .72 }),
  };
}

function mesh(group, geo, mat, position = [0,0,0]) {
  const o = new T.Mesh(geo, mat);
  o.position.set(...position);
  group.add(o);
  return o;
}
function tube(group, points, radius, mat, closed = false) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed);
  return mesh(group, new T.TubeGeometry(curve, Math.max(24, points.length * 4), radius, 8, closed), mat);
}
function lathe(group, profile, mat, pos = [0,0,0]) {
  return mesh(group, new T.LatheGeometry(profile.map(([x,y]) => new T.Vector2(x,y)), 64), mat, pos);
}
function roundedShape(w,h,r) {
  const s = new T.Shape(), x=-w/2, y=-h/2;
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
  s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);
  s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  return s;
}
function stitches(group, path, material) {
  const points = path.getSpacedPoints(65);
  const geo = new T.CapsuleGeometry(.0012,.006,3,5);
  const stitch = new T.InstancedMesh(geo,material,points.length-1);
  const temp = new T.Object3D();
  const axis = new T.Vector3(0,1,0);
  for (let i=0;i<points.length-1;i++) {
    temp.position.copy(points[i]).lerp(points[i+1],.5);
    temp.quaternion.setFromUnitVectors(axis,points[i+1].clone().sub(points[i]).normalize());
    temp.updateMatrix();stitch.setMatrixAt(i,temp.matrix);
  }
  stitch.instanceMatrix.needsUpdate = true;
  stitch.computeBoundingSphere();
  group.add(stitch);
}
function bag(m) {
  const g = new T.Group();
  // Broad base, curved sides, compressed top and gusseted edges.
  const levels = [[0,.95,.90],[.018,1,1],[.08,1.02,1.03],[.18,1.01,1],[.27,.95,.84],[.315,.82,.68],[.327,.76,.58]];
  const seg=80, vertices=[],uv=[],indices=[];
  for (let j=0;j<levels.length;j++){
    const [y,w,d]=levels[j];
    for(let i=0;i<=seg;i++){
      const a=i/seg*Math.PI*2;
      const cos=Math.cos(a),sin=Math.sin(a);
      const x=Math.sign(cos)*Math.pow(Math.abs(cos),.43)*.23*w;
      const z=Math.sign(sin)*Math.pow(Math.abs(sin),.52)*.087*d*(.94+.06*Math.cos(4*a));
      const crease=.002*Math.sin(a*9+j*.9)*Math.sin(j/(levels.length-1)*Math.PI);
      vertices.push(x,y+crease,z);
      uv.push(i/seg,j/(levels.length-1));
      if(j<levels.length-1&&i<seg){
        const k=j*(seg+1)+i;
        indices.push(k,k+seg+1,k+1,k+1,k+seg+1,k+seg+2);
      }
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
  mesh(g,geo,m.leather);
  mesh(g,new RoundedBoxGeometry(.35,.018,.11,4,.008),m.leather,[0,.321,0]);
  mesh(g,new RoundedBoxGeometry(.433,.017,.153,4,.008),m.leather,[0,.008,0]);
  const flapGeometry=new T.ExtrudeGeometry(roundedShape(.445,.17,.035),{
    depth:.014,bevelEnabled:true,bevelSegments:5,bevelThickness:.008,bevelSize:.009,curveSegments:24,
  });
  // ExtrudeGeometry's default UV projection collapses small side faces.
  // Project each triangle onto its dominant surface before sampling the leather.
  const fp=flapGeometry.attributes.position, fn=flapGeometry.attributes.normal, fu=flapGeometry.attributes.uv;
  for(let i=0;i<fp.count;i++){
    const nx=Math.abs(fn.getX(i)),ny=Math.abs(fn.getY(i)),nz=Math.abs(fn.getZ(i));
    if(nz>=nx && nz>=ny) fu.setXY(i,(fp.getX(i)+.25)/.5,(fp.getY(i)+.12)/.24);
    else if(nx>=ny) fu.setXY(i,fp.getZ(i)/.24,(fp.getY(i)+.12)/.24);
    else fu.setXY(i,(fp.getX(i)+.25)/.5,fp.getZ(i)/.5);
  }
  fu.needsUpdate=true;
  const flap=mesh(g,flapGeometry,m.leather,[0,.235,.072]);flap.rotation.x=-.07;
  const seam=[[-.18,-.071,.015],[-.205,-.049,.019],[-.209,.043,.019],[-.17,.071,.019],[.17,.071,.019],[.209,.043,.019],[.205,-.049,.019],[.18,-.071,.015]];
  const curve=new T.CatmullRomCurve3(seam.map(p=>new T.Vector3(...p)),true);
  stitches(flap,curve,m.thread);
  for(const [y,w,d] of [levels[1],levels[5]]) {
    const points=[];
    for(let i=0;i<40;i++){
      const a=i/40*Math.PI*2, cs=Math.cos(a),sn=Math.sin(a);
      points.push([Math.sign(cs)*Math.pow(Math.abs(cs),.43)*.23*w,
        y,Math.sign(sn)*Math.pow(Math.abs(sn),.52)*.087*d*(.94+.06*Math.cos(4*a))]);
    }
    tube(g,points,.0021,m.piping,true);
  }
  for(const side of [-1,1]){
    const loop=mesh(g,new T.TorusGeometry(.026,.004,8,36),m.gold,[side*.15,.309,.013]);loop.rotation.y=.06*side;
    const tab=mesh(g,new RoundedBoxGeometry(.045,.09,.018,3,.008),m.leather,[side*.15,.285,.059]);tab.rotation.z=side*.12;
  }
  tube(g,[[-.15,.325,.01],[-.138,.41,.01],[-.08,.47,.01],[0,.49,.01],[.08,.47,.01],[.138,.41,.01],[.15,.325,.01]],.013,m.leather);
  tube(g,[[-.15,.325,.014],[-.13,.407,.023],[-.075,.468,.023],[0,.483,.023],[.075,.468,.023],[.13,.407,.023],[.15,.325,.014]],.002,m.thread);
  // Zipper tape, small teeth, and pull tab on the closure.
  tube(g,[[-.17,.328,0],[0,.336,0],[.17,.328,0]],.006,m.piping);
  const teeth=new T.InstancedMesh(new RoundedBoxGeometry(.004,.005,.011,1,.001),m.gold,52);
  const tmp=new T.Object3D();
  for(let i=0;i<52;i++){let x=-.167+i*.0065;tmp.position.set(x,.337-.006*Math.abs(x)/.17,0);tmp.updateMatrix();teeth.setMatrixAt(i,tmp.matrix)}g.add(teeth);
  mesh(g,new T.TorusGeometry(.014,.003,7,18),m.gold,[.145,.343,.018]).rotation.x=.5;
  for(const x of [-.018,.018])mesh(g,new T.TorusGeometry(.034,.004,10,36),m.gold,[x,.237,.097]);
  return g;
}
function scarf(m) {
  const g = new T.Group(), geo=new T.PlaneGeometry(.66,.43,80,60);
  const vertices=geo.attributes.position, colors=[];
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i), z=vertices.getY(i);
    const fold=.038*(.5+.5*Math.cos(z*13))*Math.sin(x*20+z*9)+.033*Math.sin(z*15-x*6);
    const foldWidth=.95-.09*Math.sin(z*8);
    vertices.setXYZ(i,x*foldWidth,.098+fold,z);
    const margin=Math.max(Math.abs(x)/.33,Math.abs(z)/.215);
    colors.push(...new T.Color(margin>.88?0x8f3225:0xf8e4bd).toArray());
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  mesh(g,geo,m.silk);
  for(const edge of [-.215,.215]){
    const hem=[];
    for(let i=0;i<=24;i++){
      const x=-.33+i*.66/24,z=edge;
      const fold=.038*(.5+.5*Math.cos(z*13))*Math.sin(x*20+z*9)+.033*Math.sin(z*15-x*6);
      hem.push([x*(.95-.09*Math.sin(z*8)),.099+fold,z]);
    }
    tube(g,hem,.002,m.thread);
  }
  return g;
}
function cuff(m) {
  const g=new T.Group();
  const hoop=mesh(g,new T.TorusGeometry(.055,.009,12,54,Math.PI*1.65),m.gold,[0,.064,0]);hoop.rotation.z=.35;
  mesh(g,new T.SphereGeometry(.018,32,24),m.pearl,[-.052,.091,.004]);
  mesh(g,new T.TorusGeometry(.017,.003,10,32),m.gold,[-.052,.091,-.002]);
  for(let i=0;i<6;i++){
    const a=(i/5)*Math.PI*.75;
    mesh(g,new T.SphereGeometry(.0035,12,8),m.pearl,[.051*Math.cos(a),.064+.051*Math.sin(a),.009]);
  }
  const accent=mesh(g,new T.TorusGeometry(.027,.003,8,30,Math.PI*1.5),m.gold,[.033,.079,.006]);accent.rotation.z=.5;
  return g;
}
function plate(m) {
  const g=new T.Group();
  lathe(g,[[0,.018],[.09,.018],[.19,.018],[.227,.028],[.25,.06],[.253,.073],[.246,.08],[.238,.076],[.21,.049],[.16,.034],[0,.034]],m.ceramic);
  const rim=mesh(g,new T.TorusGeometry(.247,.003,8,64),m.gold,[0,.074,0]);rim.rotation.x=-rotation;
  lathe(g,[[0,0],[.12,0],[.14,.01],[.14,.018]],m.ceramic);
  const innerRim=mesh(g,new T.TorusGeometry(.212,.0013,6,64),m.gold,[0,.051,0]);innerRim.rotation.x=-rotation;
  for(const x of [-.012,.012]){
    const emblem=mesh(g,new T.TorusGeometry(.024,.002,8,32),m.gold,[x,.036,0]);emblem.rotation.x=-rotation;
  }
  return g;
}
function candle(m) {
  const g=new T.Group();
  lathe(g,[[0,0],[.095,0],[.103,.005],[.108,.014],[.109,.245],[.109,.263],[.103,.267],[.098,.262],[.098,.025],[0,.025]],m.glass);
  mesh(g,new T.CylinderGeometry(.097,.097,.166,64),m.wax,[0,.107,0]);
  mesh(g,new T.CylinderGeometry(.0018,.002,.025,12),m.wick,[0,.203,0]);
  const lip=mesh(g,new T.TorusGeometry(.105,.0026,10,64),m.gold,[0,.265,0]);lip.rotation.x=-rotation;
  lathe(g,[[0,0],[.094,0],[.105,.005],[.106,.012],[.102,.016]],m.glass);
  const c=document.createElement('canvas');c.width=512;c.height=320;
  const ctx=c.getContext('2d');ctx.fillStyle='#e9cda6';ctx.fillRect(0,0,512,320);ctx.strokeStyle='#774633';ctx.lineWidth=5;ctx.strokeRect(9,9,494,302);ctx.textAlign='center';ctx.fillStyle='#5c2b21';ctx.font='bold 78px Georgia';ctx.fillText('aGUCCIm',256,150);ctx.font='32px Georgia';ctx.fillText('AFTER DINNER',256,238);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const label=new T.CylinderGeometry(.111,.111,.135,32,1,true,-.88,1.76);
  mesh(g,label,new T.MeshStandardMaterial({map,roughness:.78}),[0,.14,0]);
  return g;
}
const builders=[bag,scarf,cuff,plate,candle];
export function createLuxuryProduct(index, materials) {
  const g=builders[index](materials);
  g.name=['saucebag','silk-scarf','ear-cuff','ceramic-plate','candle'][index];
  g.userData.ignoreCollision=true;
  return g;
}

