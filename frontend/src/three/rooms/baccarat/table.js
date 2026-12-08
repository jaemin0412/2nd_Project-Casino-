import * as T from 'three';
import { BACCARAT_LAYOUT } from './layout.js';

export const baccaratTableModels = {
  chips2: { file: '칩 모음.glb', pos: [1.55, 0.88, -1.4], rotY: 0.7, targetHeight: 0.1, snapBottomY: 0.88, noCastShadow: true },
};

// Rounded horseshoe. The rear indentation is reserved for the standing dealer.
function perimeter(inset = 0) {
  const w = 2.4 - inset, front = 1.3 - inset, back = -1.1 + inset;
  const p = new T.Shape();
  const move = (x,z) => p.moveTo(x,-z), line = (x,z) => p.lineTo(x,-z);
  const curve = (a,b,c,d,e,f) => p.bezierCurveTo(a,-b,c,-d,e,-f);
  move(-0.63-inset,back);
  line(-w+0.35,back); curve(-w,back,-w,back+0.3,-w,back+0.6);
  curve(-w,front*0.75,-w*0.6,front,0,front);
  curve(w*0.6,front,w,front*0.75,w,back+0.6);
  curve(w,back+0.3,w,back,w-0.35,back);
  line(0.63+inset,back); line(0.63+inset,-0.68+inset);
  curve(0.63+inset,-0.28+inset,-0.63-inset,-0.28+inset,-0.63-inset,-0.68+inset);
  p.closePath();
  return p;
}

function textMesh(text, color, width) {
  const canvas = document.createElement('canvas'); canvas.width=1024; canvas.height=160;
  const ctx=canvas.getContext('2d'); ctx.fillStyle=color; ctx.textAlign='center';
  ctx.font='54px Georgia'; ctx.fillText(text,512,100);
  const map=new T.CanvasTexture(canvas); map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(width,width/6.4),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  mesh.rotation.x=-Math.PI/2; return mesh;
}

export function buildBaccaratTable(parent, { center = BACCARAT_LAYOUT.center } = {}) {
  const table=new T.Group(); table.name='baccarat-table'; table.position.set(...center);
  const top=BACCARAT_LAYOUT.topY;
  const charcoal=new T.MeshStandardMaterial({color:0x222c2b,roughness:0.62});
  const gold=new T.MeshStandardMaterial({color:0xb9a274,metalness:0.72,roughness:0.32});
  const felt=new T.MeshStandardMaterial({color:0x105345,roughness:0.96});
  function layer(inset,y,depth,material,bevel=0.025) {
    const geo=new T.ExtrudeGeometry(perimeter(inset),{depth,bevelEnabled:true,bevelSegments:3,bevelSize:bevel,bevelThickness:bevel,curveSegments:24});
    geo.rotateX(-Math.PI/2);
    const mesh=new T.Mesh(geo,material); mesh.position.y=y; mesh.receiveShadow=true; table.add(mesh);
  }
  layer(0,top-0.13,0.08,charcoal,0.045);
  layer(0.018,top-0.045,0.012,gold,0.012);
  layer(0.04,top-0.025,0.025,charcoal,0.035);
  layer(0.15,top+0.006,0.008,felt,0.012);
  for(const x of [-1.25,1.25]) {
    const support=new T.Mesh(new T.BoxGeometry(0.16,0.63,0.8),charcoal);
    support.position.set(x,0.33,0.05); table.add(support);
    const foot=new T.Mesh(new T.BoxGeometry(0.62,0.045,1.05),gold);
    foot.position.set(x,0.04,0.05); table.add(foot);
  }
  for(const [text,x,z,width,color] of [
    ['B A C C A R A T',0,-0.06,1.15,'#c5b58d'],
    ['PLAYER',-0.65,0.76,0.5,'#d8afa9'],['BANKER',0.65,0.76,0.5,'#a2bad3'],
  ]) { const label=textMesh(text,color,width); label.position.set(x,top+0.035,z); table.add(label); }
  const glow=new T.Mesh(new T.BoxGeometry(2.8,0.016,0.018),new T.MeshBasicMaterial({color:0xd8bd85}));
  glow.position.set(0,top-0.14,1.03); table.add(glow);
  parent.add(table); return table;
}
