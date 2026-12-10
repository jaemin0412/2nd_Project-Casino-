import * as T from 'three';
import {BACCARAT_LAYOUT} from './layout.js';
export const baccaratTableModels={chips2:{file:'칩 모음.glb',pos:[1.55,.94,-1.4],rotY:.7,targetHeight:.1,snapBottomY:.94,noCastShadow:true}};
function oval(rx,rz,hole=false){const s=new T.Shape();s.absellipse(0,0,rx,rz,0,Math.PI*2,false,0);if(hole){const h=new T.Path();h.absarc(0,.5,.405,0,Math.PI*2,true);s.holes.push(h);}return s;}
function feltTexture(){
 const c=document.createElement('canvas');c.width=2048;c.height=1024;const x=c.getContext('2d'),g=x.createRadialGradient(1024,430,100,1024,512,1050);g.addColorStop(0,'#b63b4a');g.addColorStop(1,'#7c172e');x.fillStyle=g;x.fillRect(0,0,2048,1024);
 x.globalAlpha=.055;let seed=941;for(let i=0;i<16000;i++){seed=(seed*1664525+1013904223)>>>0;const px=seed%2048;seed=(seed*1664525+1013904223)>>>0;const py=seed%1024;x.fillStyle=i%2?'#f7c29d':'#18000c';x.fillRect(px,py,1,1);}x.globalAlpha=1;x.strokeStyle='#e3c689';x.lineWidth=5;x.beginPath();x.ellipse(1024,512,935,440,0,0,Math.PI*2);x.stroke();
 x.fillStyle='#f4dfaa';x.textAlign='center';x.font='bold 72px Georgia';x.fillText('BACCARAT',1024,505);
 for(const [text,cx,w]of [['PLAYER',520,430],['TIE',1024,350],['BANKER',1528,430]]){x.beginPath();x.roundRect(cx-w/2,595,w,145,45);x.strokeStyle='#e3c689';x.lineWidth=4;x.stroke();x.font='bold 53px Georgia';x.fillText(text,cx,685);}
 x.font='25px sans-serif';x.fillStyle='#e2c58e';x.fillText('A U R E U M   ·   L I V E   T A B L E',1024,830);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
export function buildBaccaratTable(parent,{center=BACCARAT_LAYOUT.center}={}){
 const group=new T.Group();group.name='baccarat-table';group.position.set(...center);const top=BACCARAT_LAYOUT.topY;
 const black=new T.MeshStandardMaterial({color:0x131318,roughness:.52,metalness:.12}),gold=new T.MeshStandardMaterial({color:0xc0a16b,metalness:.72,roughness:.31});
 const slab=(shape,y,depth,mat,bevel=.012)=>{const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:48});g.rotateX(-Math.PI/2);const mesh=new T.Mesh(g,mat);mesh.position.y=y;mesh.receiveShadow=true;group.add(mesh);return mesh;};
 slab(oval(2.4,1.25,true),top-.13,.08,black,.025);slab(oval(2.405,1.255,true),top-.045,.018,gold,.009);
 const rail=oval(2.385,1.235),inside=new T.Path();inside.absellipse(0,0,2.20,1.075,0,Math.PI*2,true,0);rail.holes.push(inside);slab(rail,top-.015,.045,black,.022);
 const shape=oval(2.20,1.075,true),feltGeo=new T.ShapeGeometry(shape,64),p=feltGeo.attributes.position,uv=feltGeo.attributes.uv;
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/4.4+.5,p.getY(i)/2.15+.5);feltGeo.rotateX(-Math.PI/2);
 const felt=new T.Mesh(feltGeo,new T.MeshStandardMaterial({map:feltTexture(),roughness:.96,metalness:0}));felt.position.y=top+.055;felt.name='baccarat-red-felt';group.add(felt);
 for(const x of [-.95,.95]){const leg=new T.Mesh(new T.CylinderGeometry(.29,.43,.64,32),black);leg.position.set(x,.37,0);group.add(leg);const foot=new T.Mesh(new T.CylinderGeometry(.48,.5,.075,32),gold);foot.position.set(x,.065,0);group.add(foot);}
 parent.add(group);return group;
}
