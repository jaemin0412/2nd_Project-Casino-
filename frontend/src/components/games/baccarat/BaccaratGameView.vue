<template>
  <main class="baccarat-game">
    <div ref="host" class="game-canvas"></div>
    <section v-if="!loaded" class="game-loading" aria-live="polite">
      <span class="eyebrow">AUREUM · PRIVATE BACCARAT</span>
      <h1>{{ error ? '게임을 불러오지 못했습니다' : '바카라 테이블 준비 중' }}</h1>
      <p>{{ error || '딜러와 나만의 게임 테이블을 준비합니다.' }}</p>
      <div class="gauge" role="progressbar" :aria-valuenow="progress" aria-valuemin="0" aria-valuemax="100"><i :style="{ width: progress + '%' }"></i></div>
      <b>{{ progress }}%</b>
      <button @click="$emit('exit')">방으로 돌아가기</button>
    </section>
    <template v-else>
      <header class="game-brand"><span>AUREUM</span><strong>PRIVATE BACCARAT</strong></header>
      <aside class="hand-panel">
        <span :class="['tracking', { live: handPresent }]">● {{ handPresent ? '오른손 인식 중' : playing ? '딜러 진행 중 · 손 입력 대기' : cameraState === 'on' ? '오른손을 보여주세요' : '오른손 칩 베팅' }}</span>
        <button :disabled="cameraState === 'permission' || cameraState === 'loading'" @click="toggleCamera">{{ cameraState === 'on' ? '카메라 끄기' : cameraState === 'loading' ? '손 인식 준비 중…' : '카메라 연결' }}</button>
        <small v-if="cameraError">{{ cameraError }}</small>
      </aside>
      <section class="game-instructions" aria-live="polite">
        <strong>{{ tableError || status }}</strong>
        <span>대표 칩 집기 → PLAYER · BANKER · TIE로 이동 → 손가락 벌려 놓기</span>
        <small>선택 단위로 칩이 놓입니다 · 마우스 드래그도 가능합니다</small>

      </section>
    </template>
    <video ref="video" class="tracking-video" muted playsinline aria-hidden="true"></video>
  </main>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { BaccaratGame } from '../../../three/games/baccarat/scene.js';
import api from '../../../api';
import { HandCamera } from '../../../three/games/baccarat/handCamera.js';
const props=defineProps({ playing: Boolean, betting: Object, roomId: Number });
const emit=defineEmits(['ready','error','exit','place-chip','table-state']);
const host=ref(null),video=ref(null),loaded=ref(false),progress=ref(0),error=ref('');
const status=ref(''),cameraState=ref('off'),cameraError=ref(''),handPresent=ref(false);
let game,handCamera,dead=false,lastSeen=0,presenceTimer,pollTimer,table;
const tableError=ref('');
const tableAbort=new AbortController();
function publishTable(state){if(dead)return;table=state;game.syncTable(state);emit('table-state',state);}
async function pollTable(){
  try{const res=await api.get('/baccarat/rooms/'+props.roomId+'/state',{signal:tableAbort.signal,timeout:8000});if(dead)return;tableError.value='';publishTable(res.data.data);}
  catch(e){if(!dead){tableError.value=e.response?.data?.message||'테이블 연결을 확인하고 있습니다.';emit('table-state',{phase:'CONNECTING',roundId:table?.roundId,connectionError:true});}}
  finally{if(!dead)pollTimer=setTimeout(pollTable,document.hidden?2500:800);}
}
async function confirmBet(payload){
  if(!table?.roundId||table.phase!=='BETTING')throw Error('현재 베팅 시간이 아닙니다.');
  const response=await api.post('/baccarat/rooms/'+props.roomId+'/bets',{...payload,roundId:table.roundId},{signal:tableAbort.signal});
  if(!dead)publishTable(response.data.data);return response.data.data;
}
onMounted(async()=>{
  try {
    game=new BaccaratGame(host.value,{onProgress:p=>{if(!dead)progress.value=Math.round(p);},onStatus:s=>{if(!dead)status.value=s;},onBet:bet=>emit('place-chip',bet)});
    await game.start();if(dead)return;
    loaded.value=true;game.setBetting(props.betting,props.playing);game.bet=confirmBet;
    game.leave=()=>{clearTimeout(pollTimer);tableAbort.abort();return api.post('/baccarat/rooms/'+props.roomId+'/leave',{}).catch(()=>{});};
    emit('ready',game);pollTable();
    handCamera=new HandCamera(video.value,{
      // Keep inference off the rendering thread and use CPU inference to avoid GPU contention.
      preferGPU:()=>false,
      onState:s=>{if(dead)return;cameraState.value=s;if(s!=='on')handPresent.value=false;},
      onError:message=>{if(dead)return;cameraError.value=message;game.setCameraEnabled(false);},
      onResult:data=>{if(dead)return;handPresent.value=!!data.points;lastSeen=performance.now();game.handFrame(data);},
    });
    presenceTimer=setInterval(()=>{if(performance.now()-lastSeen>300)handPresent.value=false;},150);
  } catch(e) {if(!dead){error.value=e.message;game?.dispose();emit('error',e);}}
});
watch(()=>[props.playing,props.betting],()=>{game?.setBetting(props.betting,props.playing);if(handCamera)handCamera.paused=props.playing;},{deep:true});
async function toggleCamera(){
  if(cameraState.value==='on'){handCamera.stop();game.setCameraEnabled(false);return;}
  cameraError.value='';handCamera.paused=props.playing;game.setCameraEnabled(true);await handCamera.start();
}
onBeforeUnmount(()=>{dead=true;clearTimeout(pollTimer);tableAbort.abort();clearInterval(presenceTimer);handCamera?.stop();game?.dispose();});
</script>

<style scoped>
.baccarat-game,.game-canvas { position:fixed;inset:0;background:#101816; }
.game-canvas :deep(canvas) { display:block;width:100%;height:100%;touch-action:none; }
.game-brand { position:fixed;top:92px;left:28px;display:grid;gap:5px;color:#cabb96;pointer-events:none; }
.game-brand span { font:22px Georgia;letter-spacing:7px; }.game-brand strong { font:10px sans-serif;letter-spacing:3px; }
.hand-panel { position:fixed;right:24px;top:104px;z-index:38;display:grid;gap:8px;width:218px;padding:12px 16px;background:#14211de6;border:1px solid #c5b48244;border-radius:12px;color:#d8d3be; }
.tracking { font-size:12px;color:#c5baa1; }.tracking.live { color:#8fe0ad; }
button { border:1px solid #bfaa734f;background:#28362e;color:#ecdfbe;border-radius:7px;padding:8px 12px;cursor:pointer; }button:disabled{opacity:.5;cursor:wait;}
.hand-panel small { color:#e7b5a9;font-size:11px; }
.game-instructions { position:fixed;left:28px;bottom:208px;max-width:min(570px,65vw);display:grid;gap:5px;padding:10px 14px;color:#ece2c8;background:#102019ce;border-left:2px solid #bfa877;border-radius:5px;pointer-events:none; }
.game-instructions strong { font-size:13px; }.game-instructions span,.game-instructions small{font-size:11px;color:#b9c7bd;}.game-instructions button{pointer-events:auto;justify-self:start;margin-top:4px;}
.game-loading { position:fixed;inset:0;z-index:39;background:radial-gradient(ellipse at center,#19372b,#0d1411 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;color:#e7d5a6; }
.eyebrow{font-size:11px;letter-spacing:4px;}.game-loading h1{font-size:24px;font-weight:500;margin:0}.game-loading p{font-size:13px;color:#bccbbb;margin:0}.gauge{width:min(360px,70vw);height:6px;background:#33473b;border-radius:4px;overflow:hidden}.gauge i{display:block;height:100%;background:linear-gradient(90deg,#3eaa6d,#a1e0aa);transition:width .15s}.game-loading b{font-size:12px;color:#a1e0aa}
.tracking-video { position:fixed;width:1px;height:1px;opacity:0;pointer-events:none; }
@media(max-width:800px){.hand-panel{right:12px;width:175px}.game-brand{left:12px}.game-instructions{left:12px;bottom:225px;max-width:55vw}.game-instructions span{display:none}}
</style>
