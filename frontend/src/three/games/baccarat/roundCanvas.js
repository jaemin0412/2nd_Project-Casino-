import {parseCard} from '../../../games/common/cards.js';
export const PHASE_LABELS={WAITING:'다음 판 준비',SHUFFLING:'딜러 셔플',DEALING:'카드 배분',FIRST_OPEN:'첫 카드 공개',BETTING:'베팅 시간',REVEAL:'카드 공개',RESULT:'라운드 결과',SHOWTIME:'딜러 쇼타임',CONNECTING:'경기 연결 확인 중'};
export function roundRect(ctx,x,y,w,h,r=12){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
export function drawCard(ctx,code,x,y,w,h){
  const shown=!!code&&code!=='?',card=shown?parseCard(code):null;
  roundRect(ctx,x,y,w,h,9);ctx.fillStyle=shown?'#fff9eb':'#682133';ctx.fill();ctx.strokeStyle=shown?'#d7c49b':'#d3ac70';ctx.lineWidth=2;ctx.stroke();
  ctx.textAlign='left';if(card){ctx.fillStyle=card.red?'#ba2642':'#122d33';ctx.font=`bold ${Math.round(w*.28)}px Georgia`;ctx.fillText(card.rank,x+w*.12,y+h*.29);ctx.textAlign='center';ctx.font=`${Math.round(w*.55)}px Georgia`;ctx.fillText(card.suit,x+w/2,y+h*.72);}
  else{ctx.strokeStyle='#b87e61';ctx.lineWidth=1;for(let i=1;i<5;i++){ctx.beginPath();ctx.moveTo(x+8,y+h*i/5);ctx.lineTo(x+w-8,y+h*i/5);ctx.stroke();}ctx.fillStyle='#f2d39b';ctx.textAlign='center';ctx.font=`${Math.round(w*.4)}px Georgia`;ctx.fillText('♠',x+w/2,y+h*.62);}
}
export function publicScore(cards=[]){
  if(!cards.length||cards.every(c=>!c))return '—';const total=cards.filter(Boolean).reduce((sum,c)=>{const r=c.slice(1);return sum+(r==='A'?1:['10','J','Q','K'].includes(r)?0:Number(r));},0)%10;
  return total+(cards.some(c=>!c)?' 공개':' 점');
}
export function drawPublicRound(ctx,state={},width=1280,height=720,{spectator=false,seconds=null,title}={}){
  ctx.clearRect(0,0,width,height);const sx=width/1280,sy=height/720;ctx.save();ctx.scale(sx,sy);
  ctx.fillStyle=spectator?'#10121b':'rgba(12,17,28,.82)';roundRect(ctx,0,0,1280,720,24);ctx.fill();ctx.strokeStyle='#cbb37b';ctx.lineWidth=3;roundRect(ctx,3,3,1274,714,24);ctx.stroke();
  ctx.textAlign='left';ctx.fillStyle='#dbc593';ctx.font='bold 32px Georgia';ctx.fillText(title||(spectator?'CASH-NO · SPECTATOR SALON':'CASH-NO · MY TABLE'),38,52);
  ctx.textAlign='right';ctx.fillStyle=state.live===false?'#d4b982':'#9ee1bd';ctx.font='24px sans-serif';ctx.fillText(state.live===false?'딜러 시연 · 경기 대기':`공용 경기 · ${state.players||0}명`,1240,50);
  ctx.textAlign='center';ctx.fillStyle='#f4e6c4';ctx.font='bold 29px sans-serif';ctx.fillText((PHASE_LABELS[state.phase]||'테이블 준비')+(seconds!==null&&state.phase==='BETTING'?` · ${seconds}초`:''),640,100);
  const result=state.result,player=state.playerCards||[],banker=state.bankerCards||[];
  for(const [name,cards,x,color]of [['PLAYER',player,50,'#f0a3b1'],['BANKER',banker,670,'#9cc9f4']]){
    ctx.fillStyle=color;ctx.font='bold 29px Georgia';ctx.textAlign='left';ctx.fillText(name,x+20,156);ctx.textAlign='right';ctx.fillStyle='#eee6d1';ctx.font='25px sans-serif';ctx.fillText(publicScore(cards),x+550,156);
    const codes=cards.length?cards:[null,null],w=codes.length===3?130:150,h=204,gap=20,start=x+(570-(codes.length*w+(codes.length-1)*gap))/2;
    codes.forEach((code,i)=>drawCard(ctx,code,start+i*(w+gap),184,w,h));
  }
  ctx.textAlign='center';ctx.font='22px sans-serif';ctx.fillStyle='#b7c7c5';ctx.fillText('공개된 카드만 표시됩니다 · 모든 좌석이 같은 패를 봅니다',640,426);
  if(result){ctx.fillStyle=result.winner==='BANKER'?'#a6ceff':result.winner==='PLAYER'?'#ffb4c0':'#c6e5b8';ctx.font='bold 40px Georgia';ctx.fillText(result.winner==='TIE'?'TIE · 무승부':result.winner+' WIN',640,480);}
  ctx.restore();
}
