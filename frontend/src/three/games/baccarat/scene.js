import { DealerMotion } from './dealerMotion.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildBaccaratTable } from '../../rooms/baccarat/table.js';
import { createBaccaratCard, disposeCard } from '../../rooms/baccarat/cards.js';
import { RightRig } from './rightHandRig.js';
import { ChipGesture } from './chipGesture.js';
import { CHIP_DENOMS } from '../../../games/common/chips.js';

const clamp=T.MathUtils.clamp;
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};

export class BaccaratGame {
  constructor(host,{onStatus,onProgress,onBet}) {
    Object.assign(this,{host,onStatus,onProgress,onBet});
    this.dead=false; this.cards=[]; this.gesture=new ChipGesture();this.locked=true;this.carrying=false;this.unit=500; this.pointer={x:0.3,z:0.1};
    this.abortController=new AbortController(); this.scene=new T.Scene();
    this.scene.background=new T.Color(0x101816); this.scene.fog=new T.Fog(0x101816,7,16);
    this.camera=new T.PerspectiveCamera(48,1,0.03,24);
    this.camera.position.set(0,1.49,1.48); this.camera.lookAt(0,1.03,-0.72);
    this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));
    this.renderer.outputColorSpace=T.SRGBColorSpace;
    this.renderer.toneMapping=T.ACESFilmicToneMapping; this.renderer.toneMappingExposure=1.15;
    this.renderer.domElement.dataset.scene='baccarat-game';host.appendChild(this.renderer.domElement);
    this.scene.add(new T.HemisphereLight(0xfff3da,0x172822,2.1));
    const key=new T.DirectionalLight(0xffe6c6,2.8); key.position.set(-2,4,3);this.scene.add(key);
    const fill=new T.DirectionalLight(0xbfd7d2,1.4);fill.position.set(3,2,-1);this.scene.add(fill);
    this.table=buildBaccaratTable(this.scene);
    this.shufflePacks=[-1,1].map(sign=>{const pack=createBaccaratCard('?');pack.scale.set(0.7,8,0.7);pack.position.set(sign*0.1,0.98,-1.05);this.scene.add(pack);return pack;});
    this.betZones=[{option:'PLAYER',x:-0.72,z:-0.62,color:'#bd7773'},{option:'TIE',x:0,z:-0.62,color:'#87b596'},{option:'BANKER',x:0.72,z:-0.62,color:'#83a6cf'}];
    for(const zone of this.betZones){
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const ctx=canvas.getContext('2d');
      ctx.strokeStyle=zone.color;ctx.lineWidth=5;ctx.strokeRect(12,12,488,232);ctx.fillStyle=zone.color;ctx.textAlign='center';ctx.font='bold 45px Georgia';ctx.fillText(zone.option,256,140);
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
      const mesh=new T.Mesh(new T.PlaneGeometry(0.58,0.30),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));mesh.rotation.x=-Math.PI/2;mesh.position.set(zone.x,0.943,zone.z);this.scene.add(mesh);
    }
    this.chipHome=new T.Vector3(0.55,0.965,0.10);
    this.chip=this.makeChip(500);this.chip.position.copy(this.chipHome);this.scene.add(this.chip);
    this.placed=this.makeChip(500);this.placed.visible=false;this.scene.add(this.placed);
    const ground=new T.Mesh(new T.PlaneGeometry(20,20),new T.MeshStandardMaterial({color:0x131b19,roughness:0.95}));
    ground.rotation.x=-Math.PI/2;this.scene.add(ground);
    const backdrop=new T.Mesh(new T.PlaneGeometry(12,5),new T.MeshStandardMaterial({color:0x202722,roughness:0.9}));
    backdrop.position.set(0,2,-4);this.scene.add(backdrop);
    this.rig=new RightRig();
    this.marker=new T.Mesh(new T.RingGeometry(0.012,0.018,24),new T.MeshBasicMaterial({color:0xd8c28d,side:T.DoubleSide,depthTest:false}));
    this.marker.rotation.x=-Math.PI/2;this.marker.renderOrder=20;this.scene.add(this.marker);
    this.resize=()=>{if(this.dead)return;const w=host.clientWidth,h=host.clientHeight;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h);};
    this.observer=new ResizeObserver(this.resize);this.observer.observe(host);this.resize();
    this.bindMouse(); this.last=performance.now();this.tick(this.last);
  }

  async start() {
    this.onProgress(5);
    const loader=new GLTFLoader();
    const dealerPromise=(async()=>{
      const response=await fetch('/models/'+encodeURIComponent('딜러누나서있음(리깅).glb'),{signal:this.abortController.signal});
      if(!response.ok)throw Error('딜러 모델을 불러오지 못했습니다.');
      const total=Number(response.headers.get('content-length'))||70000000;
      const reader=response.body.getReader(),parts=[];let size=0;
      while(true){const {done,value}=await reader.read();if(done)break;parts.push(value);size+=value.length;this.onProgress(Math.min(65,5+size/total*60));}
      const bytes=new Uint8Array(size);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length;}
      const gltf=await loader.parseAsync(bytes.buffer,'');
      if(this.dead){this.disposeObject(gltf.scene);throw Error('입장이 취소되었습니다.');}
      const dealer=gltf.scene;dealer.updateMatrixWorld(true);
      const box=new T.Box3().setFromObject(dealer),height=box.max.y-box.min.y;
      dealer.scale.setScalar(1.72/height);dealer.updateMatrixWorld(true);
      box.setFromObject(dealer);const center=box.getCenter(new T.Vector3());
      dealer.position.set(-center.x,-box.min.y,-1.48-center.z);
      dealer.name='Rigged_Original_Standing_Dealer';this.scene.add(dealer);this.dealerMotion=new DealerMotion(dealer);
    })();
    const handPromise=this.rig.load(this.scene).then(()=>{if(this.dead){this.rig.dispose();throw Error('입장이 취소되었습니다.');}this.rig.root.visible=false;});
    await Promise.all([dealerPromise,handPromise]);
    if(this.dead)throw Error('입장이 취소되었습니다.');
    this.onProgress(85);await this.renderer.compileAsync(this.scene,this.camera);
    if(this.dead)throw Error('입장이 취소되었습니다.');
    this.ready=true;this.onProgress(100);this.status('단위를 선택하고 대표 칩을 베팅 구역에 놓으세요.');
    return this;
  }

  status(text){this.onStatus(text);}
  prepare(){this.cancel();this.clearCards();this.gesture.reset();this.dealt=false;this.status('딜러가 카드를 준비합니다.');}
  cancel(){if(this.round){this.round.resolve(false);this.round=null;}this.carrying=false;this.gesture.reset();}
  clearCards(){for(const card of this.cards)disposeCard(card.object);this.cards=[];}

  syncTable(state){
    if(this.dead)return;
    if(state.roundId!==this.tableState?.roundId){this.cancel();this.clearCards();this.tableRoundId=state.roundId;}
    this.tableState=state;this.tableReceived=performance.now();
    const phase=state.phase;
    const hands={player:state.playerCards||[],banker:state.bankerCards||[]};
    for(let i=0;i<Math.max(hands.player.length,hands.banker.length);i++)for(const side of ['player','banker']){
      if(i>=hands[side].length)continue;
      const key=side+i,code=hands[side][i]||'?';
      let card=this.cards.find(c=>c.key===key);
      if(!card){
        const object=createBaccaratCard(code);object.rotation.x=0;this.table.add(object);
        card={key,id:i*2+(side==='banker'?1:0),side,object,target:new T.Vector3((side==='player'?-0.54:0.25)+i*0.23,0.936,0.10),angle:0,goal:0,code};this.cards.push(card);
        const sheet=object.children[0];sheet.scale.set(0.8,1,0.8);sheet.rotation.x=Math.PI;sheet.position.z=0.168;
      } else if(card.code!==code){
        const fresh=createBaccaratCard(code),old=card.object.children[0],sheet=fresh.children[0];
        fresh.remove(sheet);sheet.position.copy(old.position);sheet.rotation.copy(old.rotation);sheet.scale.copy(old.scale);
        card.object.remove(old);disposeCard(old);card.object.add(sheet);card.code=code;
      }
    }
    this.status(({WAITING:'다음 게임을 준비합니다.',SHUFFLING:'딜러가 남은 카드를 셔플합니다.',DEALING:'양쪽에 두 장씩 뒷면으로 배분합니다.',FIRST_OPEN:'첫 번째 카드를 공개합니다.',BETTING:'대표 칩을 집어 베팅 구역에 놓으세요.',REVEAL:'딜러가 두 번째 카드와 추가 카드를 공개합니다.',RESULT:'게임 결과를 확인하세요.'})[phase]||'테이블 준비 중');
  }
  updateTable(now,dt){
    const s=this.tableState;if(!s)return;
    const elapsed=Math.max(0,(s.serverTime-s.phaseStartedAt+now-this.tableReceived)/1000);
    this.dealerMotion?.update(s.phase,elapsed,dt);
    this.shufflePacks.forEach((pack,i)=>{pack.visible=s.phase==='SHUFFLING';pack.position.x=(i?1:-1)*(0.085+Math.sin(elapsed*7)*0.035);pack.position.y=0.985+i*0.02+Math.sin(elapsed*7+i)*0.012;});
    for(const c of this.cards){
      const dealing=s.phase==='DEALING';const p=dealing?ease((elapsed-c.id*0.45)/0.6):1;
      c.object.visible=!dealing||elapsed>=c.id*0.45;
      c.object.position.lerpVectors(new T.Vector3(c.side==='player'?-0.15:0.15,1.01,-0.12),c.target,p);
      c.object.position.y+=Math.sin(p*Math.PI)*0.045;
      let goal=0;
      if(s.phase==='FIRST_OPEN'&&c.id<2)goal=Math.PI*ease((elapsed-c.id*0.25)/0.65);
      if(s.phase==='BETTING'&&c.id<2)goal=Math.PI;
      if(s.phase==='REVEAL')goal=c.id<2?Math.PI:Math.PI*ease((elapsed-(c.id-2)*0.45)/0.75);
      if(s.phase==='RESULT')goal=Math.PI;
      c.angle+=(goal-c.angle)*(1-Math.exp(-dt*14));c.object.rotation.x=-c.angle;
    }
  }
  makeChip(amount){
    const unit=CHIP_DENOMS.find(c=>c.value===this.unit)||CHIP_DENOMS[1];
    const edge=new T.MeshStandardMaterial({color:unit.color,roughness:0.6});
    const face=new T.MeshStandardMaterial({color:0xf5e8c9,roughness:0.7});
    const chip=new T.Mesh(new T.CylinderGeometry(0.072,0.072,0.016,32),[edge,face,face]);
    this.labelChip(chip,amount);return chip;
  }
  labelChip(chip,amount){
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const ctx=canvas.getContext('2d');
    const denom=CHIP_DENOMS.find(c=>c.value===this.unit)||CHIP_DENOMS[1];
    ctx.fillStyle=denom.color;ctx.fillRect(0,0,256,256);ctx.strokeStyle='#e7d3a0';ctx.lineWidth=12;ctx.beginPath();ctx.arc(128,128,107,0,Math.PI*2);ctx.stroke();ctx.fillStyle=denom.text;ctx.font='bold '+(amount>=10000?42:54)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(amount.toLocaleString(),128,130);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;chip.material[1].map?.dispose();chip.material[1].map=map;chip.material[1].needsUpdate=true;chip.material[0].color.set(denom.color);
  }
  setBetting(state,locked){
    if(this.dead)return;this.locked=locked;
    if(state?.unit&&this.unit!==state.unit){this.unit=state.unit;this.labelChip(this.chip,this.unit);}
    const zone=this.betZones.find(z=>z.option===state?.option);
    const signature=state?.option+':'+state?.amount;
    if(signature!==this.betSignature&&zone&&state.amount>0){this.labelChip(this.placed,state.amount);this.placed.position.set(zone.x,0.96,zone.z+0.08);}
    this.betSignature=signature;this.placed.visible=!!zone&&state.amount>0;
    this.chip.visible=!locked;if(locked)this.cancelChip();
  }
  cancelChip(){this.carrying=false;this.gesture.reset();this.chip.position.copy(this.chipHome);}
  overChip(){return Math.hypot(this.pointer.x-this.chipHome.x,this.pointer.z-this.chipHome.z)<0.14;}
  targetZone(){return this.betZones.find(z=>Math.abs(this.pointer.x-z.x)<0.29&&Math.abs(this.pointer.z-z.z)<0.19);}
  dropChip(){
    if(!this.carrying)return;
    const zone=this.targetZone();this.cancelChip();
    if(zone&&!this.locked){this.onBet?.({option:zone.option,amount:this.unit});this.status(zone.option+' 구역에 '+this.unit.toLocaleString()+' 칩을 놓았습니다.');}
    else this.status('베팅 구역 밖입니다. 칩을 다시 집어 놓으세요.');
  }
  setCameraEnabled(enabled){this.cameraEnabled=enabled;this.cancelChip();this.tracking=null;this.seen=0;}
  handFrame(data){
    const now=performance.now();if(!this.cameraEnabled||this.locked||now-data.timestamp>250)return;
    if(data.points?.length===21){const p=data.points;const x=[0,5,9,13,17].reduce((s,i)=>s+1-p[i].x,0)/5;const y=[0,5,9,13,17].reduce((s,i)=>s+p[i].y,0)/5;
      const goalX=clamp((x-0.5)/0.32,-0.5,0.5)*1.9,goalZ=clamp((y-0.55)/0.3,-0.5,0.5)*1.6-0.2;
      const a=1-Math.exp(-Math.min((now-(this.lastInput||now-33))/1000,0.1)*24);this.lastInput=now;
      this.pointer.x+=(goalX-this.pointer.x)*a;this.pointer.z+=(goalZ-this.pointer.z)*a;
      this.tracking=data.world;this.seen=now;this.retarget=true;
    }
    const g=this.gesture.update({points:data.points,world:data.world,confidence:data.confidence,overChip:this.overChip(),now});
    if(g.cancelled)this.cancelChip();
    if(g.grabbed){this.carrying=true;this.status('칩을 잡았습니다. 원하는 구역에서 손가락을 벌려 놓으세요.');}
    if(g.released)this.dropChip();
  }
  bindMouse(){
    const canvas=this.renderer.domElement;
    this.mouseMove=e=>{if(this.cameraEnabled||this.locked)return;const b=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),this.camera);const p=new T.Vector3();if(ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-0.965),p)){this.pointer.x=clamp(p.x,-1,1);this.pointer.z=clamp(p.z,-1,0.4);}};
    this.mouseDown=e=>{if(this.cameraEnabled||this.locked||e.button!==0)return;this.mouseMove(e);if(this.overChip()){this.carrying=true;canvas.setPointerCapture(e.pointerId);}};
    this.mouseUp=e=>{if(this.cameraEnabled||this.locked)return;this.mouseMove(e);this.dropChip();};
    this.mouseCancel=()=>this.cancelChip();
    canvas.addEventListener('pointermove',this.mouseMove);canvas.addEventListener('pointerdown',this.mouseDown);canvas.addEventListener('pointerup',this.mouseUp);canvas.addEventListener('pointercancel',this.mouseCancel);
  }

  tick=(now)=>{
    if(this.dead)return;this.raf=requestAnimationFrame(this.tick);
    if(document.hidden||now-this.last<16)return;
    const dt=Math.min((now-this.last)/1000,0.05);this.last=now;
    if(this.ready){
      if(this.cameraEnabled&&now-this.seen>250){this.cancelChip();this.tracking=null;}
      const rig=this.rig,root=rig.root;root.visible=!this.locked&&(!this.cameraEnabled||!!this.tracking);
      const alpha=1-Math.exp(-dt*24);
      if(this.tracking&&!this.carrying){if(this.retarget){rig.cacheTracking(this.tracking);this.retarget=false;}rig.blendTracking(alpha);}else rig.pose(this.carrying?'pinch':'relaxed',alpha);
      root.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,-0.06)),alpha);root.updateMatrixWorld(true);
      const anchor=new T.Vector3(this.pointer.x,1.025,this.pointer.z);
      const offset=rig.contact(this.carrying).sub(root.position),target=anchor.clone().sub(offset);
      root.position.lerp(target,alpha);root.updateMatrixWorld(true);
      if(this.carrying)this.chip.position.set(this.pointer.x,0.99,this.pointer.z);
      else this.chip.position.copy(this.chipHome);
      this.marker.visible=!this.locked&&(this.carrying||this.overChip());
      this.marker.material.color.set(this.carrying&&this.targetZone()?0x9cdda5:0xd8c28d);
      this.marker.position.set(this.pointer.x,0.953,this.pointer.z);
    }
    this.updateTable(now,dt);
    this.renderer.render(this.scene,this.camera);
  };

  disposeObject(root){const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>{t.dispose();t.source?.data?.close?.();});}
  dispose(){if(this.dead)return;this.dead=true;this.cancel();this.abortController.abort();cancelAnimationFrame(this.raf);this.observer.disconnect();this.disposeObject(this.scene);this.scene.clear();this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove();}
}
