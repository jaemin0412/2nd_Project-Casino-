import * as T from 'three';
export function roundedBlock(w,h,d,color,{radius=.08,metalness=0,roughness=.8}={}){
  const r=Math.min(radius,w/3,d/3,h/3),s=new T.Shape();s.moveTo(-w/2+r,-d/2);s.lineTo(w/2-r,-d/2);s.quadraticCurveTo(w/2,-d/2,w/2,-d/2+r);s.lineTo(w/2,d/2-r);s.quadraticCurveTo(w/2,d/2,w/2-r,d/2);s.lineTo(-w/2+r,d/2);s.quadraticCurveTo(-w/2,d/2,-w/2,d/2-r);s.lineTo(-w/2,-d/2+r);s.quadraticCurveTo(-w/2,-d/2,-w/2+r,-d/2);
  const g=new T.ExtrudeGeometry(s,{depth:Math.max(.005,h-2*r),bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:2,curveSegments:8});g.rotateX(-Math.PI/2);g.translate(0,-h/2+r,0);
  return new T.Mesh(g,new T.MeshStandardMaterial({color,metalness,roughness}));
}
export function canvasSign(title,subtitle,width=2,height=.5){
  const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*height/width);const x=c.getContext('2d');x.fillStyle='#101019';x.fillRect(0,0,c.width,c.height);x.strokeStyle='#c7ad70';x.lineWidth=4;x.strokeRect(3,3,c.width-6,c.height-6);x.textAlign='center';x.fillStyle='#edd8a5';x.font=`${Math.round(c.height*.28)}px Georgia`;x.fillText(title,c.width/2,c.height*.43);x.fillStyle='#bdb6a7';x.font=`${Math.round(c.height*.15)}px sans-serif`;x.fillText(subtitle,c.width/2,c.height*.78);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,toneMapped:false}));
}
export function cityTexture(){
  const c=document.createElement('canvas');c.width=1536;c.height=768;const x=c.getContext('2d'),sky=x.createLinearGradient(0,0,0,768);sky.addColorStop(0,'#080c23');sky.addColorStop(.6,'#293047');sky.addColorStop(1,'#80705a');x.fillStyle=sky;x.fillRect(0,0,1536,768);
  let seed=2187;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<95;i++){x.fillStyle=`rgba(255,235,188,${.2+rnd()*.6})`;x.fillRect(rnd()*1536,rnd()*340,1+rnd()*2,1+rnd()*2);}
  for(let layer=0;layer<3;layer++)for(let p=-20;p<1536;){const w=30+rnd()*80,h=80+rnd()*(220+layer*70),y=665-h+layer*28;x.fillStyle=['#303348','#202535','#101924'][layer];x.fillRect(p,y,w,h+120);for(let a=p+6;a<p+w-4;a+=9)for(let b=y+10;b<740;b+=13)if(rnd()>.42){x.fillStyle=rnd()>.75?'#dbe9ee':'#c9ab70';x.globalAlpha=.2+rnd()*.55;x.fillRect(a,b,3,5);}x.globalAlpha=1;p+=w+4;}
  const glow=x.createLinearGradient(0,710,0,768);glow.addColorStop(0,'rgba(204,166,98,.08)');glow.addColorStop(1,'rgba(244,200,129,.4)');x.fillStyle=glow;x.fillRect(0,710,1536,58);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}
export function buildNightWindow(parent,{position=[0,2,-7.7],rotationY=0,width=5,height=2.6}={}){
  const group=new T.Group();group.name='casino-night-window';group.position.set(...position);group.rotation.y=rotationY;parent.add(group);
  const view=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:cityTexture(),toneMapped:false}));group.add(view);
  const gold=new T.MeshStandardMaterial({color:0xb79b64,metalness:.65,roughness:.4});
  for(const x of [-width/2,width/2]){const m=new T.Mesh(new T.BoxGeometry(.055,height+.12,.1),gold);m.position.set(x,0,.045);group.add(m);}
  for(const y of [-height/2,height/2]){const m=new T.Mesh(new T.BoxGeometry(width+.1,.055,.1),gold);m.position.set(0,y,.045);group.add(m);}
  for(const x of [-width/6,width/6]){const m=new T.Mesh(new T.BoxGeometry(.025,height,.07),gold);m.position.set(x,0,.04);group.add(m);}return group;
}
