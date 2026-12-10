import * as T from 'three';
import {seatView} from './seatView.js';
export function createParticipantMarkers(scene){
 const root=new T.Group();root.name='baccarat-shared-seats';scene.add(root);const labels=new Map(),matrix=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3();
 const bodyMat=new T.MeshStandardMaterial({color:0x1c1c24,roughness:.82}),skinMat=new T.MeshStandardMaterial({color:0xc7a68a,roughness:.9}),gold=new T.MeshStandardMaterial({color:0xb79b67,metalness:.6,roughness:.4});
 const head=new T.InstancedMesh(new T.SphereGeometry(.12,12,8),skinMat,10),body=new T.InstancedMesh(new T.CapsuleGeometry(.165,.28,3,10),bodyMat,10),arms=new T.InstancedMesh(new T.CylinderGeometry(.05,.06,.3,8),bodyMat,20),hands=new T.InstancedMesh(new T.SphereGeometry(.065,8,6),skinMat,20);
 const chairSeat=new T.InstancedMesh(new T.BoxGeometry(.56,.14,.50),bodyMat,10),chairBack=new T.InstancedMesh(new T.BoxGeometry(.56,.67,.13),bodyMat,10),chairBase=new T.InstancedMesh(new T.CylinderGeometry(.27,.3,.04,16),gold,10);
 for(const m of [head,body,arms,hands,chairSeat,chairBack,chairBase]){m.frustumCulled=false;root.add(m);}
 const set=(mesh,index,frame,local,scale=[1,1,1],rotation=null)=>{const p=new T.Vector3(...local).applyQuaternion(frame.orientation).add(frame.position.clone().setY(0));q.copy(frame.orientation);if(rotation)q.multiply(new T.Quaternion().setFromEuler(new T.Euler(...rotation)));s.fromArray(scale);matrix.compose(p,q,s);mesh.setMatrixAt(index,matrix);};
 for(let i=0;i<10;i++){const f=seatView(i+1);set(chairSeat,i,f,[0,.48,0]);set(chairBack,i,f,[0,.88,-.22]);set(chairBase,i,f,[0,.08,0]);set(head,i,f,[0,0,0],[0,0,0]);set(body,i,f,[0,0,0],[0,0,0]);for(let j=0;j<2;j++){set(arms,i*2+j,f,[0,0,0],[0,0,0]);set(hands,i*2+j,f,[0,0,0],[0,0,0]);}}
 return {sync(people=[]){
   const live=new Set(people.filter(p=>!p.self).map(p=>p.seatNo));
   for(let i=0;i<10;i++){const f=seatView(i+1),visible=live.has(i+1),scale=visible?[1,1,1]:[0,0,0];set(head,i,f,[0,1.43,0],scale);set(body,i,f,[0,1.02,0],scale);for(let j=0;j<2;j++){const sign=j?1:-1;set(arms,i*2+j,f,[sign*.225,1.02,.07],scale,[.65,0,sign*.17]);set(hands,i*2+j,f,[sign*.24,.91,.22],scale);}}
   for(const m of [head,body,arms,hands])m.instanceMatrix.needsUpdate=true;
   for(const [id,label]of labels)if(!live.has(id)){label.material.map.dispose();label.material.dispose();root.remove(label);labels.delete(id);}
   for(const p of people.filter(p=>!p.self)){
     let label=labels.get(p.seatNo);const signature=[p.nickname,p.confirmed,p.betOption,p.betAmount].join(':');
     if(!label){const c=document.createElement('canvas');c.width=512;c.height=160;const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;label=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));label.scale.set(.7,.22,1);const f=seatView(p.seatNo);label.position.copy(f.position).setY(1.7);root.add(label);labels.set(p.seatNo,label);}
     if(label.userData.signature===signature)continue;label.userData.signature=signature;const c=label.material.map.image,ctx=c.getContext('2d');ctx.clearRect(0,0,512,160);ctx.fillStyle='#121927ee';ctx.fillRect(2,2,508,156);ctx.strokeStyle=p.confirmed?'#a4deb8':'#d1ba83';ctx.lineWidth=3;ctx.strokeRect(3,3,506,154);ctx.textAlign='center';ctx.fillStyle='#f2dfad';ctx.font='bold 36px sans-serif';ctx.fillText(String(p.nickname||'플레이어').slice(0,12)+' · '+p.seatNo+'번',256,58);ctx.fillStyle='#c0d2d0';ctx.font='28px sans-serif';ctx.fillText(p.confirmed?p.betOption+' '+Number(p.betAmount).toLocaleString():'같은 판을 플레이 중',256,113);label.material.map.needsUpdate=true;
   }
  },update(camera){for(const label of labels.values()){const distance=label.position.distanceTo(camera.position),width=Math.max(.16,Math.min(.65,distance*.22));label.scale.set(width,width*160/512,1);}}};
}
