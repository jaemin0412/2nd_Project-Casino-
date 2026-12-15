import * as T from 'three';
import {roundedBlock,canvasSign,buildNightWindow} from '../../common/casinoDecor.js';
import {drawPublicRound} from '../../games/baccarat/roundCanvas.js';

export const baccaratLoungeSeats=[2.05,3.25,4.45].map((z,i)=>({id:'baccarat-lounge-'+(i+1),type:'seat',name:'관전 살롱 '+(i+1)+'번 좌석',pos:[-4.65,0,z],sitPos:[-4.65,1.24,z],lookAt:[-7.45,1.9,3.25],radius:.75}));

export function buildBaccaratLounge(parent){
 const root=new T.Group();root.name='baccarat-spectator-salon';parent.add(root);
 const gold=new T.MeshStandardMaterial({color:0xbfa06a,metalness:.72,roughness:.36}),black=new T.MeshStandardMaterial({color:0x141218,roughness:.64});
 const box=(w,h,d,x,y,z,mat)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);root.add(m);return m;};
 box(4.15,.065,5.05,-5.45,.035,3.25,new T.MeshStandardMaterial({color:0x211a22,roughness:1}));
 for(const x of [-7.52,-3.38])box(.022,.012,5.05,x,.074,3.25,gold);
 for(const z of [.73,5.77])box(4.15,.012,.022,-5.45,.074,z,gold);
 const screenWall=roundedBlock(.17,2.75,4.72,0x12121a,{radius:.04});screenWall.position.set(-7.55,1.55,3.25);root.add(screenWall);
 const frame=roundedBlock(.11,2.32,4.16,0xbfa06a,{radius:.025,metalness:.65,roughness:.34});frame.position.set(-7.42,1.93,3.25);root.add(frame);
 const screenCanvas=document.createElement('canvas');screenCanvas.width=1536;screenCanvas.height=864;const map=new T.CanvasTexture(screenCanvas);map.colorSpace=T.SRGBColorSpace;
 const screen=new T.Mesh(new T.PlaneGeometry(4.02,2.26),new T.MeshBasicMaterial({map,toneMapped:false}));screen.position.set(-7.30,1.93,3.25);screen.rotation.y=Math.PI/2;screen.name='baccarat-live-spectator-screen';root.add(screen);
 const title=canvasSign('THE CASH-NO SALON','공용 경기 관전 · 골드 라운지',2.75,.42);title.position.set(-5.45,2.95,5.5);root.add(title);
 for(const seat of baccaratLoungeSeats){
   const chair=new T.Group();chair.name=seat.id;chair.position.set(...seat.pos);chair.rotation.y=-Math.PI/2;root.add(chair);
   const base=new T.Mesh(new T.CylinderGeometry(.42,.44,.06,32),gold);base.position.y=.10;chair.add(base);
   const post=new T.Mesh(new T.CylinderGeometry(.14,.20,.31,20),black);post.position.y=.28;chair.add(post);
   for(const [w,h,d,x,y,z,color]of [[.97,.20,.92,0,.52,0,0x38232d],[1,.72,.18,0,.91,-.39,0x28202b],[.15,.28,.88,-.53,.67,0,0x19171e],[.15,.28,.88,.53,.67,0,0x19171e]]){
     const cushion=roundedBlock(w,h,d,color,{radius:.075});cushion.position.set(x,y,z);chair.add(cushion);
   }
   const stripe=new T.Mesh(new T.BoxGeometry(.025,.56,.025),gold);stripe.position.set(-.49,.94,-.49);chair.add(stripe);const stripe2=stripe.clone();stripe2.position.x=.49;chair.add(stripe2);
 }
 for(const z of [1.25,5.24]){
   const pedestal=new T.Mesh(new T.CylinderGeometry(.06,.16,.49,20),gold);pedestal.position.set(-5.16,.32,z);root.add(pedestal);
   const top=new T.Mesh(new T.CylinderGeometry(.32,.32,.06,32),new T.MeshStandardMaterial({color:0x242029,roughness:.4,metalness:.18}));top.position.set(-5.16,.59,z);root.add(top);
   const lamp=new T.Mesh(new T.CylinderGeometry(.065,.1,.20,12),new T.MeshBasicMaterial({color:0xefcf94}));lamp.position.set(-5.16,.72,z);root.add(lamp);
 }
 const canopy=roundedBlock(3.9,.09,4.9,0x111116,{radius:.03});canopy.position.set(-5.45,3.12,3.25);root.add(canopy);
 for(const z of [.85,5.65])box(3.7,.012,.014,-5.45,3.065,z,new T.MeshBasicMaterial({color:0xe9ca8e}));
 const pendant=new T.InstancedMesh(new T.BoxGeometry(.018,.34,.018),gold,24),matrix=new T.Matrix4();for(let i=0;i<24;i++){matrix.makeTranslation(-5.65+(i%4)*.16,2.87,1.45+Math.floor(i/4)*.7);pendant.setMatrixAt(i,matrix);}root.add(pendant);
 const light=new T.PointLight(0xffd7a2,19,7);light.position.set(-5.4,2.6,3.2);light.castShadow=false;root.add(light);
 let snapshot={live:false,phase:'SHOWTIME',playerCards:[],bankerCards:[],recentRounds:[]},received=performance.now(),signature='';
 function setState(state){snapshot=state;received=performance.now();signature='';}
 function update(now){
   const seconds=Math.max(0,Math.ceil(((snapshot.deadline||0)-(snapshot.serverTime||0)-(now-received))/1000));const key=JSON.stringify([snapshot.phase,snapshot.roundId,snapshot.playerCards,snapshot.bankerCards,snapshot.result,snapshot.participants,snapshot.live,snapshot.connectionError,seconds]);if(key===signature)return;signature=key;
   const c=screenCanvas.getContext('2d');drawPublicRound(c,snapshot,1536,864,{spectator:true,seconds});c.save();c.scale(1.2,1.2);
   c.fillStyle='#d9c897';c.font='22px sans-serif';c.textAlign='center';c.fillText(snapshot.connectionError?'관전 서버 연결 준비 중 · 딜러 시연을 감상하세요':'관전 전용 · 이 화면에서는 베팅에 참여하지 않습니다',640,530);
   const people=snapshot.participants||[];c.fillStyle='#a9c6c3';c.font='20px sans-serif';c.fillText(people.slice(0,5).map(p=>p.nickname+(p.confirmed?' ✓':'')).join('     '),640,575);
   const rows=snapshot.recentRounds||[];rows.slice(0,12).reverse().forEach((r,i)=>{let winner;try{winner=(typeof r.resultData==='string'?JSON.parse(r.resultData):r.resultData)?.winner;}catch{}if(!winner)return;c.fillStyle=winner==='BANKER'?'#83afe8':winner==='PLAYER'?'#e48f9d':'#93d3ad';c.beginPath();c.arc(354+i*52,632,15,0,Math.PI*2);c.fill();});c.restore();map.needsUpdate=true;
 }
 update(performance.now());return {root,setState,update};
}

export function buildBaccaratAttractions(parent){
 const gallery=new T.Group();gallery.name='baccarat-card-gallery';parent.add(gallery);const exhibits=[];
 for(const [i,suit]of ['♠','♥','♦','♣'].entries()){
   const x=[-5.45,-3.65,3.65,5.45][i],c=document.createElement('canvas');c.width=512;c.height=768;const ctx=c.getContext('2d');ctx.fillStyle='#15121b';ctx.fillRect(0,0,512,768);ctx.strokeStyle='#c4a467';ctx.lineWidth=12;ctx.strokeRect(14,14,484,740);ctx.textAlign='center';ctx.fillStyle='#dfc18b';ctx.font='100px Georgia';ctx.fillText('A',256,180);ctx.font='260px Georgia';ctx.fillText(suit,256,500);ctx.font='26px sans-serif';ctx.fillText('CASH-NO COLLECTION',256,665);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   const art=new T.Mesh(new T.BoxGeometry(.72,1.08,.045),new T.MeshStandardMaterial({map,metalness:.35,roughness:.52,emissive:0x3a2910,emissiveIntensity:.12}));art.position.set(x,1.9,-7.52);gallery.add(art);const shelf=roundedBlock(.98,.08,.40,0x15151b,{radius:.025});shelf.position.set(x,1.29,-7.5);gallery.add(shelf);exhibits.push(art);
 }
 buildNightWindow(parent,{position:[7.73,2.12,-3.4],rotationY:-Math.PI/2,width:5.5,height:2.65});
 const sign=canvasSign('CASH-NO · CARD ATELIER','바카라 아트 컬렉션 · 가까이에서 감상하세요',3.5,.5);sign.position.set(0,3.0,-7.55);gallery.add(sign);
 return {update(camera){for(const art of exhibits){const distance=Math.hypot(camera.position.x-art.position.x,camera.position.z-art.position.z);art.material.emissiveIntensity=distance<2.4?.7:.12;}}};
}
