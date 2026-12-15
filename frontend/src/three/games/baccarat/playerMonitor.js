import * as T from 'three';
import {drawPublicRound,roundRect} from './roundCanvas.js';
import {CHIP_DENOMS} from '../../../games/common/chips.js';

const options=['PLAYER','TIE','BANKER'];
export class PlayerMonitor {
  constructor(scene){
    this.root=new T.Group();this.root.name='baccarat-personal-monitor';scene.add(this.root);
    this.canvas=document.createElement('canvas');this.canvas.width=1280;this.canvas.height=720;
    this.map=new T.CanvasTexture(this.canvas);this.map.colorSpace=T.SRGBColorSpace;this.map.anisotropy=4;
    this.width=1.04;this.height=this.width*720/1280;
    this.mesh=new T.Mesh(new T.PlaneGeometry(this.width,this.height),new T.MeshBasicMaterial({map:this.map,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide}));this.mesh.renderOrder=25;this.root.add(this.mesh);
    this.state={};this.command={stage:'CHIP',chip:500,zone:'PLAYER'};this.bet={};
  }
  setSeat(frame){this.frame=frame;this.root.position.copy(frame.point(0,1.18,1.24));this.root.lookAt(frame.position);this.root.updateMatrixWorld(true);this.signature='';}
  actionPoint(stage,index){
    const x=stage==='CHIP'?155+index*310:225+index*415,y=stage==='CHIP'?657:548;
    return this.root.localToWorld(new T.Vector3((x/1280-.5)*this.width,(.5-y/720)*this.height,.015));
  }
  pick(ray){if(!this.root.visible)return null;const hit=ray.intersectObject(this.mesh,false)[0];if(!hit?.uv)return null;const x=hit.uv.x*1280,y=(1-hit.uv.y)*720;
    if(y>=613&&y<=704){const index=Math.max(0,Math.min(3,Math.floor(x/320)));return {type:'unit',index,value:CHIP_DENOMS[index].value,point:hit.point};}
    if(y>=489&&y<=600){const index=Math.max(0,Math.min(2,Math.floor(x/(1280/3))));return {type:'bet',index,option:options[index],point:hit.point};}
    return {type:'panel',point:hit.point};
  }
  sync(state,command,bet,locked,now){
    this.state=state||{};this.root.visible=!!this.state.phase&&!['WAITING','SHUFFLING'].includes(this.state.phase);this.command=command||this.command;this.bet=bet||{};
    const elapsed=Math.max(0,now-(this.state.receivedAt||now)),seconds=Math.max(0,Math.ceil(((this.state.deadline||0)-(this.state.serverTime||0)-elapsed)/1000));
    const signature=JSON.stringify([this.frame?.seatNo,this.state.roundId,this.state.phase,this.state.playerCards,this.state.bankerCards,this.state.result,this.command.stage,this.command.chip,this.command.zone,this.bet.option,this.bet.amount,locked,seconds]);
    if(signature===this.signature)return;this.signature=signature;
    const c=this.canvas.getContext('2d');drawPublicRound(c,this.state,1280,720,{seconds,title:`CASH-NO · SEAT ${this.frame?.seatNo||5} · ROUND ${this.state.roundNo||'—'}`});
    // Upright, close, high-contrast controls live on the seat's fixed glass panel.
    options.forEach((option,i)=>{const x=20+i*420,active=this.command.stage==='ZONE'&&this.command.zone===option,chosen=this.bet.option===option;
      c.fillStyle=i===0?'rgba(106,27,47,.93)':i===1?'rgba(17,68,48,.93)':'rgba(18,57,102,.93)';roundRect(c,x,491,400,105,13);c.fill();c.strokeStyle=active?'#ffe39c':chosen?'#ead7a2':'#8b988e';c.lineWidth=active?6:2;c.stroke();c.textAlign='center';c.fillStyle='#fff9e9';c.font='bold 34px Georgia';c.fillText(option,x+200,539);c.font='22px sans-serif';c.fillStyle='#d5dccd';c.fillText(chosen&&this.bet.amount?Number(this.bet.amount).toLocaleString()+' 칩':i===0?'2.0×':i===1?'9.0×':'1.95×',x+200,574);
    });
    CHIP_DENOMS.forEach((chip,i)=>{const x=25+i*315,selected=this.command.chip===chip.value;c.fillStyle=selected?'rgba(114,88,43,.94)':'rgba(21,31,39,.94)';roundRect(c,x,615,300,78,12);c.fill();c.strokeStyle=selected?'#f5d796':'#586968';c.lineWidth=selected?4:1;c.stroke();c.fillStyle='#fff5da';c.font='bold 30px sans-serif';c.textAlign='center';c.fillText(chip.value.toLocaleString(),x+150,664);});
    if(locked){c.fillStyle='rgba(8,13,23,.48)';c.fillRect(10,488,1260,215);c.fillStyle='#dcd2b9';c.font='23px sans-serif';c.textAlign='center';c.fillText(this.state.myBet?'베팅 완료 · 공용 카드 공개를 기다려주세요':'딜러 진행 중 · 공개 카드 확인',640,594);}
    this.map.needsUpdate=true;
  }
}
