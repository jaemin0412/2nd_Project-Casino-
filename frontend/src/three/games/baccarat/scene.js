import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { prepareDealerTextures } from './dealerTextures.js';
import { HeadLook } from './headLook.js';
import { shufflePose, revealProgress } from './choreography.js';
import { buildDealerPod } from '../../rooms/baccarat/dealerPod.js';
import { DealerMotion } from './dealerMotion.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildGameTable } from './table.js';
import { createParticipantMarkers } from './participants.js';
import { createBaccaratCard, disposeCard, bendCard } from '../../rooms/baccarat/cards.js';
import { RightRig } from './rightHandRig.js';
import { ChipGesture } from './chipGesture.js';
import { CHIP_DENOMS } from '../../../games/common/chips.js';

const clamp=T.MathUtils.clamp;
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};

export class BaccaratGame {
  constructor(host,{onStatus,onProgress,onBet}) {
    Object.assign(this,{host,onStatus,onProgress,onBet});
    this.dead=false; this.cards=[]; this.gesture=new ChipGesture();this.locked=true;this.carrying=false;this.unit=500; this.pointer={x:0.3,z:0.1};
    this.headLook=new HeadLook();this.inputBlocked=false;
    this.abortController=new AbortController(); this.scene=new T.Scene();
    this.scene.background=new T.Color(0x0c2522); this.scene.fog=new T.Fog(0x0c2522,7,16);
    this.camera=new T.PerspectiveCamera(48,1,0.03,24);
    this.camera.position.set(0,1.49,1.48); this.camera.lookAt(0,1.03,-0.72);this.baseCamera=this.camera.quaternion.clone();
    this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));
    this.renderer.outputColorSpace=T.SRGBColorSpace;
    this.renderer.toneMapping=T.ACESFilmicToneMapping; this.renderer.toneMappingExposure=1.15;
    this.renderer.domElement.dataset.scene='baccarat-game';host.appendChild(this.renderer.domElement);
    this.scene.add(new T.HemisphereLight(0xfff3da,0x172822,2.1));
    const key=new T.DirectionalLight(0xffe6c6,2.8); key.position.set(-2,4,3);this.scene.add(key);
    const fill=new T.DirectionalLight(0xbfd7d2,1.4);fill.position.set(3,2,-1);this.scene.add(fill);
    this.table=buildGameTable(this.scene);this.participantMarkers=createParticipantMarkers(this.scene);
    buildDealerPod(this.scene);
    this.shufflePacks=[-1,1].map(sign=>{
      const pack=new T.Group();pack.visible=false;pack.userData.sign=sign;
      for(let i=0;i<4;i++){const sheet=createBaccaratCard('?');sheet.rotation.x=0;sheet.children[0].rotation.x=Math.PI;sheet.scale.setScalar(.78);sheet.position.y=i*.005;pack.add(sheet);}
      this.scene.add(pack);return pack;
    });
    this.betZones=[{option:'PLAYER',x:-0.72,z:-0.62,color:'#ffb2b6'},{option:'TIE',x:0,z:-0.62,color:'#b9ffb5'},{option:'BANKER',x:0.72,z:-0.62,color:'#b9dcff'}];
    for(const zone of this.betZones){
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const ctx=canvas.getContext('2d');
      ctx.fillStyle=zone.option==='PLAYER'?'rgba(96,26,47,.84)':zone.option==='BANKER'?'rgba(15,58,102,.84)':'rgba(17,64,39,.84)';ctx.fillRect(12,12,488,232);
      ctx.strokeStyle=zone.color;ctx.lineWidth=5;ctx.strokeRect(12,12,488,232);ctx.fillStyle=zone.color;ctx.textAlign='center';ctx.font='bold 45px Georgia';ctx.fillText(zone.option,256,140);
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
      const mesh=new T.Mesh(new T.PlaneGeometry(0.58,0.30),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));mesh.rotation.x=-Math.PI/2;mesh.position.set(zone.x,0.943,zone.z);this.scene.add(mesh);
    }
    this.chipHome=new T.Vector3(-.16,.965,.10);
    this.sources=CHIP_DENOMS.map((denom,i)=>{const chip=this.makeChip(denom.value);chip.position.set((i-1.5)*.32,.965,.10);chip.name='chip-source-'+denom.value;chip.userData.unit=denom.value;this.scene.add(chip);return chip;});
    this.chip=this.makeChip(500);this.chip.name='carried-chip';this.chip.visible=false;this.scene.add(this.chip);
    this.placed=this.makeChip(500);this.placed.visible=false;this.scene.add(this.placed);
    const ground=new T.Mesh(new T.PlaneGeometry(20,20),new T.MeshStandardMaterial({color:0x131b19,roughness:0.95}));
    ground.rotation.x=-Math.PI/2;this.scene.add(ground);
    const backdrop=new T.Mesh(new T.PlaneGeometry(12,5),new T.MeshStandardMaterial({color:0x133e35,roughness:0.9}));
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
    loader.setMeshoptDecoder(MeshoptDecoder);
    const dealerPromise=(async()=>{
      const response=await fetch('/models/'+encodeURIComponent('딜러누나.glb'),{signal:this.abortController.signal});
      if(!response.ok)throw Error('딜러 모델을 불러오지 못했습니다.');
      const total=Number(response.headers.get('content-length'))||32725352;
      const reader=response.body.getReader(),parts=[];let size=0;
      while(true){const {done,value}=await reader.read();if(done)break;parts.push(value);size+=value.length;this.onProgress(Math.min(65,5+size/total*60));}
      const bytes=new Uint8Array(size);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length;}
      const gltf=await loader.parseAsync(bytes.buffer,'');
      if(this.dead){this.disposeObject(gltf.scene);throw Error('입장이 취소되었습니다.');}
      const dealer=gltf.scene;await prepareDealerTextures(dealer);if(this.dead){this.disposeObject(dealer);throw Error('입장이 취소되었습니다.');}dealer.updateMatrixWorld(true);
      const box=new T.Box3().setFromObject(dealer),height=box.max.y-box.min.y;
      dealer.scale.setScalar(0.95/height);dealer.updateMatrixWorld(true);
      box.setFromObject(dealer);const center=box.getCenter(new T.Vector3());
      dealer.position.set(-center.x,0.94-box.min.y,-1.50-center.z);
      dealer.name='Baccarat_UpperBody_Dealer';this.scene.add(dealer);this.dealerMotion=new DealerMotion(dealer);
    })();
    const handPromise=this.rig.load(this.scene).then(()=>{if(this.dead){this.rig.dispose();throw Error('입장이 취소되었습니다.');}this.rig.root.visible=false;});
    await Promise.all([dealerPromise,handPromise]);
    if(this.dead)throw Error('입장이 취소되었습니다.');
    this.onProgress(85);await this.renderer.compileAsync(this.scene,this.camera);
    if(this.dead)throw Error('입장이 취소되었습니다.');
    this.ready=true;this.onProgress(100);this.status('앞에 놓인 단위별 칩을 집어 베팅 구역에 놓으세요.');
    return this;
  }

  status(text){this.onStatus(text);}
  prepare(){this.cancel();this.clearCards();this.gesture.reset();this.dealt=false;this.status('딜러가 카드를 준비합니다.');}
  cancel(){if(this.round){this.round.resolve(false);this.round=null;}this.carrying=false;this.gesture.reset();}
  clearCards(){for(const card of this.cards)disposeCard(card.object);this.cards=[];}

  syncTable(state){
    if(this.dead)return;
    if(state.roundId!==this.tableState?.roundId){this.cancel();this.clearCards();this.tableRoundId=state.roundId;}
    this.tableState=state;this.tableReceived=performance.now();this.participantMarkers.sync(state.participants);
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
    this.shufflePacks.forEach((pack,i)=>{
      pack.visible=s.phase==='SHUFFLING';if(!pack.visible)return;
      const p=shufflePose(elapsed,pack.userData.sign);pack.position.set(p.x,p.y,p.z);pack.rotation.set(0,p.yaw,0);
      pack.children.forEach((card,j)=>{card.position.y=j*.005+(i?1:0)*p.merge*.0025;bendCard(card,p.bend*(.9+j*.04));});
    });
    for(const c of this.cards){
      const dealing=s.phase==='DEALING';const p=dealing?ease((elapsed-c.id*0.63)/0.57):1;
      c.object.visible=!dealing||elapsed>=c.id*0.63;
      c.object.position.lerpVectors(new T.Vector3(c.side==='player'?-0.15:0.15,1.01,-0.12),c.target,p);
      c.object.position.y+=Math.sin(p*Math.PI)*0.045;
      const progress=revealProgress(s.phase,elapsed,c.id),goal=Math.PI*progress;
      c.angle+=(goal-c.angle)*(1-Math.exp(-dt*12));c.object.rotation.x=-c.angle;
      // A short-edge lift with just 6mm of spring, relaxing flat after release.
      bendCard(c.object,Math.sin(c.angle)*.006+Math.sin(p*Math.PI)*.003);

    }
  }
  makeChip(amount){
    const unit=CHIP_DENOMS.find(c=>c.value===amount)||CHIP_DENOMS[1];
    const edge=new T.MeshStandardMaterial({color:unit.color,roughness:0.6});
    const face=new T.MeshStandardMaterial({color:0xf5e8c9,roughness:0.7});
    const chip=new T.Mesh(new T.CylinderGeometry(0.072,0.072,0.016,32),[edge,face,face]);
    chip.rotation.y=Math.PI/2;this.labelChip(chip,amount);return chip;
  }
  labelChip(chip,amount,unit=amount){
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const ctx=canvas.getContext('2d');
    const denom=CHIP_DENOMS.find(c=>c.value===unit)||CHIP_DENOMS[1];
    ctx.fillStyle=denom.color;ctx.fillRect(0,0,256,256);ctx.strokeStyle='#e7d3a0';ctx.lineWidth=12;ctx.beginPath();ctx.arc(128,128,107,0,Math.PI*2);ctx.stroke();ctx.fillStyle=denom.text;ctx.font='bold '+(amount>=10000?42:54)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(amount.toLocaleString(),128,130);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;chip.material[1].map?.dispose();chip.material[1].map=map;chip.material[1].needsUpdate=true;chip.material[0].color.set(denom.color);
  }
  setBetting(state,locked){
    if(this.dead)return;this.locked=locked;
    if(state?.unit)this.unit=state.unit;
    const zone=this.betZones.find(z=>z.option===state?.option);
    const signature=state?.option+':'+state?.amount;
    if(signature!==this.betSignature&&zone&&state.amount>0){this.labelChip(this.placed,state.amount,state.unit);this.placed.position.set(zone.x,0.96,zone.z+0.08);}
    this.betSignature=signature;this.placed.visible=!!zone&&state.amount>0;
    this.sources.forEach(c=>{c.material[0].emissive.setHex(!locked&&c.userData.unit===this.unit?0x20200a:0);});if(locked)this.cancelChip();
  }
  cancelChip(){this.carrying=false;this.chip.visible=false;this.gesture.reset();}
  sourceAt(){return this.sources.find(c=>Math.hypot(this.pointer.x-c.position.x,this.pointer.z-c.position.z)<.135);}
  grabChip(){const source=this.sourceAt();if(!source)return;this.carriedUnit=source.userData.unit;this.carrying=true;this.labelChip(this.chip,this.carriedUnit);this.chip.visible=true;}
  setInputBlocked(blocked){this.inputBlocked=blocked;this.cancelChip();}
  calibrateHead(){return this.headLook.calibrate();}
  setHeadSettings({enabled,gain,reverse}){this.headLook.enabled=enabled;this.headLook.gain=gain;this.headLook.reverse=reverse;}
  overChip(){return !!this.sourceAt();}
  targetZone(){return this.betZones.find(z=>Math.abs(this.pointer.x-z.x)<0.29&&Math.abs(this.pointer.z-z.z)<0.19);}
  dropChip(){
    if(!this.carrying)return;
    const zone=this.targetZone(),amount=this.carriedUnit;this.cancelChip();
    if(zone&&!this.locked){this.onBet?.({option:zone.option,amount});this.status(zone.option+' 구역에 '+amount.toLocaleString()+' 칩을 놓았습니다.');}
    else this.status('베팅 구역 밖입니다. 칩을 다시 집어 놓으세요.');
  }
  setCameraEnabled(enabled){this.cameraEnabled=enabled;if(!enabled){this.headLook.reset();this.dealerMotion?.presence(false);}this.cancelChip();this.tracking=null;this.seen=0;}
  handFrame(data){
    const now=performance.now();if(!this.cameraEnabled||now-data.timestamp>450)return;
    if(data.faceSampled){this.headLook.frame(data.face,now);this.dealerMotion?.presence(!!data.face);}
    if(this.locked||this.inputBlocked||data.points===undefined)return;
    if(data.points?.length===21){
      const p=data.points,pinch={x:(p[4].x+p[8].x)/2,y:(p[4].y+p[8].y)/2};
      const x=1-pinch.x,y=pinch.y;
      const goalX=clamp((x-.5)/.34,-.5,.5)*1.9,goalZ=clamp((y-.52)/.34,-.5,.5)*1.36-.30;
      const a=1-Math.exp(-Math.min((now-(this.lastInput||now-33))/1000,.1)*30);this.lastInput=now;
      this.pointer.x+=(goalX-this.pointer.x)*a;this.pointer.z+=(goalZ-this.pointer.z)*a;
      this.tracking=data.world;this.seen=now;this.retarget=true;
    }
    const g=this.gesture.update({points:data.points,world:data.world,confidence:data.confidence,aspect:data.aspect,overChip:this.overChip(),now});
    if(g.cancelled)this.cancelChip();
    if(g.grabbed){this.grabChip();this.status('칩을 잡았습니다. 원하는 구역에서 손가락을 벌려 놓으세요.');}
    if(g.released)this.dropChip();
  }

  bindMouse(){
    const canvas=this.renderer.domElement;
    this.mouseMove=e=>{if(this.cameraEnabled||this.locked||this.inputBlocked)return;const b=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),this.camera);const p=new T.Vector3();if(ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-0.965),p)){this.pointer.x=clamp(p.x,-1,1);this.pointer.z=clamp(p.z,-1,0.4);}};
    this.mouseDown=e=>{if(this.cameraEnabled||this.locked||this.inputBlocked||e.button!==0)return;this.mouseMove(e);if(this.overChip()){this.grabChip();canvas.setPointerCapture(e.pointerId);}};
    this.mouseUp=e=>{if(this.cameraEnabled||this.locked||this.inputBlocked)return;this.mouseMove(e);this.dropChip();};
    this.mouseCancel=()=>this.cancelChip();
    canvas.addEventListener('pointermove',this.mouseMove);canvas.addEventListener('pointerdown',this.mouseDown);canvas.addEventListener('pointerup',this.mouseUp);canvas.addEventListener('pointercancel',this.mouseCancel);
  }

  tick=(now)=>{
    if(this.dead)return;this.raf=requestAnimationFrame(this.tick);
    if(document.hidden||now-this.last<16)return;
    const dt=Math.min((now-this.last)/1000,0.05);this.last=now;
    if(this.ready){
      if(this.cameraEnabled&&now-this.seen>400){this.cancelChip();this.tracking=null;}
      const view=this.headLook.update(dt);this.camera.quaternion.copy(this.baseCamera).multiply(new T.Quaternion().setFromEuler(new T.Euler(view.pitch,view.yaw,0,'YXZ')));
      const rig=this.rig,root=rig.root;root.visible=!this.locked&&!this.inputBlocked&&(!this.cameraEnabled||!!this.tracking);
      if(root.visible){
      const alpha=1-Math.exp(-dt*24);
      if(this.tracking&&!this.carrying){if(this.retarget){rig.cacheTracking(this.tracking);this.retarget=false;}rig.blendTracking(alpha);}else rig.pose(this.carrying?'pinch':'relaxed',alpha);
      root.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,-0.06)),alpha);root.updateMatrixWorld(true);
      const anchor=new T.Vector3(this.pointer.x,1.025,this.pointer.z);
      const offset=rig.contact(this.carrying).sub(root.position),target=anchor.clone().sub(offset);
      root.position.lerp(target,alpha);root.updateMatrixWorld(true);
      if(this.carrying)this.chip.position.set(this.pointer.x,0.99,this.pointer.z);
      this.chip.visible=this.carrying;
      this.marker.visible=!this.locked&&!this.inputBlocked&&(this.carrying||this.overChip());
      this.marker.material.color.set(this.carrying&&this.targetZone()?0x9cdda5:0xd8c28d);
      this.marker.position.set(this.pointer.x,0.953,this.pointer.z);
      }else this.marker.visible=false;
    }
    this.updateTable(now,dt);
    this.renderer.render(this.scene,this.camera);
  };

  disposeObject(root){const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>{t.dispose();t.source?.data?.close?.();});}
  dispose(){if(this.dead)return;this.dead=true;this.cancel();this.abortController.abort();cancelAnimationFrame(this.raf);this.observer.disconnect();this.disposeObject(this.scene);this.scene.clear();this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove();}
}
