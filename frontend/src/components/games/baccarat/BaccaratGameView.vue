<template>
  <main class="baccarat-game">
    <div ref="host" class="game-canvas"></div>
    <section v-if="!loaded" class="game-loading" aria-live="polite">
      <span class="eyebrow">CASH-NO · LIVE BACCARAT</span>
      <h1>{{ error ? '게임을 불러오지 못했습니다' : '바카라 테이블 준비 중' }}</h1>
      <p>{{ error || '함께 플레이할 공용 바카라 테이블을 준비합니다.' }}</p>
      <div class="gauge" role="progressbar" :aria-valuenow="progress" aria-valuemin="0" aria-valuemax="100"><i :style="{ width: progress + '%' }"></i></div>
      <b>{{ progress }}%</b>
      <button @click="$emit('exit')">방으로 돌아가기</button>
    </section>
    <template v-else>
      <header class="game-brand"><span>CASH-NO</span><strong>LIVE BACCARAT</strong></header>
      <BaccaratParticipants :state="liveTable"/>
      <GameSidePanel class="hand-panel" fixed>
        <button class="help-button" @click="showHelp=true">게임 방법 · 메뉴</button>
        <span :class="['tracking', { live: handPresent }]">● {{ handPresent ? '오른손 인식 중' : playing ? '딜러 진행 중 · 손 입력 대기' : cameraState === 'on' ? '오른손을 보여주세요' : '마우스로 베팅 가능' }}</span>
        <button :disabled="cameraState === 'permission' || cameraState === 'loading'" @click="toggleCamera">{{ cameraState === 'on' ? '카메라 끄기' : cameraState === 'loading' ? '손 인식 준비 중…' : '카메라 연결' }}</button>
      <GameCameraOptions v-model:preview="showPreview" v-model:left-hand="swapHand" v-model:head-look="headEnabled" :active="cameraState === 'on'">
        <video ref="video" muted playsinline aria-hidden="true"></video>
        <svg viewBox="0 0 640 480" aria-hidden="true"><circle v-for="(p,i) in handPoints" :key="i" :cx="(1-p.x)*640" :cy="p.y*480" r="5" fill="#a5f7bb"/></svg>
      </GameCameraOptions>
        <template v-if="cameraState==='on'">
          <span class="tracking">{{facePresent?(headCalibrated?'● 얼굴 인식 · 고개로 시야 이동':'● 정면 보정 중 · 잠깐 정면을 유지하세요'):'○ 얼굴을 정면으로 보여주세요'}} · {{fps}}fps</span>
          <button @click="calibrate">정면 보정</button><div class="look-buttons"><button @click="game?.lookSide(-1)">왼쪽 좌석</button><button @click="game?.lookSide(0)">정면</button><button @click="game?.lookSide(1)">오른쪽 좌석</button></div>

          <label>시선 감도 <input aria-label="시선 감도" type="range" min="1" max="4" step="0.2" v-model.number="headGain">{{headGain}}×</label>
          <details><summary>인식 설정</summary><label><input type="checkbox" v-model="headReverse">고개 좌우 반전</label><small>조명을 정면에 두고 손 전체가 화면 안에 들어오게 해주세요.</small></details>
        </template>
        <small v-if="cameraError">{{ cameraError }}</small>
      </GameSidePanel>
      <section class="game-instructions" aria-live="polite">
        <strong>{{tableError || (cameraState==='on' && !playing ? commandHint : status)}}</strong>
        <div v-if="cameraState==='on' && !playing" class="command-step"><b>{{commandState.stage==='CHIP'?'① 칩 선택':'② 베팅 구역 선택'}}</b><span>{{commandState.chip.toLocaleString()}} 칩 {{commandState.stage==='ZONE'?'→ '+commandState.zone:''}}</span><em>{{commandState.pose==='fist'?'주먹':commandState.pose==='index'?'검지 이동':'검지를 보여주세요'}}</em></div>
        <span>검지로 좌우 이동 → 손바닥 → 주먹으로 집기 → 검지로 구역 이동 → 손바닥 → 주먹으로 놓기</span>
        <small>검지 아래: 칩 선택으로 돌아가기 · 칩을 놓은 주먹 1.5초 유지: 연속 놓기 · V 손짓 또는 베팅 완료 버튼으로 제출</small>

      </section>
    </template>
    <BaccaratHelp v-if="showHelp" ref="helpDialog" :camera-state="cameraState" :camera-error="cameraError" @tutorial-camera="setTutorialCamera" @close="showHelp=false"/>


  </main>
</template>

<script setup>
import { activeMenu } from '../../../settings/inputProtection.js';
import GameCameraOptions from '../common/GameCameraOptions.vue';
import GameSidePanel from '../common/GameSidePanel.vue';
import { onMounted, onBeforeUnmount, ref, watch, computed, nextTick } from 'vue';
import { BaccaratGame } from '../../../three/games/baccarat/scene.js';
import api from '../../../api';
import BaccaratParticipants from './BaccaratParticipants.vue';
import BaccaratHelp from './BaccaratHelp.vue';
import { useGameCameraSetting } from '../common/useGameCameraSetting.js';
import { HandCamera } from '../../../three/games/baccarat/handCamera.js';
const props=defineProps({ playing: Boolean, betting: Object, roomId: Number });
const emit=defineEmits(['ready','error','exit','place-chip','select-chip','confirm-bet','table-state']);
const host=ref(null),video=ref(null),loaded=ref(false),progress=ref(0),error=ref('');
const showHelp=ref(false),showPreview=useGameCameraSetting('baccarat', 'preview', false),headEnabled = useGameCameraSetting('baccarat', 'headEnabled', true),headGain = useGameCameraSetting('baccarat', 'headGain', 2.6),headReverse = useGameCameraSetting('baccarat', 'headReverse', false),swapHand = useGameCameraSetting('baccarat', 'swapHand', false),facePresent=ref(false),handPoints=ref([]),fps=ref(0);
const commandState=ref({stage:'CHIP',chip:500,zone:'PLAYER',pose:'none'});
const commandHint=computed(()=>commandState.value.stage==='ZONE'?'검지로 구역 이동 · 손바닥 → 주먹으로 놓기 · 아래로 취소':'검지로 좌우 칩 이동 · 손바닥 → 주먹으로 집기');
const headCalibrated=ref(false);
const helpDialog=ref(null), tutorialCamera=ref(false);
const status=ref(''),cameraState=ref('off'),cameraError=ref(''),handPresent=ref(false);
let game,handCamera,dead=false,lastSeen=0,presenceTimer,pollTimer,table;
const liveTable=ref(null);
const tableError=ref('');
const tableAbort=new AbortController();
function publishTable(state){if(dead||!state||state.serverTime<table?.serverTime)return;table=state;liveTable.value=state;game.syncTable(state);emit('table-state',state);}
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
    game=new BaccaratGame(host.value,{onProgress:p=>{if(!dead)progress.value=Math.round(p);},onStatus:s=>{if(!dead)status.value=s;},onBet:bet=>emit('place-chip',bet),onConfirm:()=>emit('confirm-bet'),onSelectChip:unit=>emit('select-chip',unit),onHeadState:s=>{if(!dead)headCalibrated.value=s.calibrated;},onCommandState:s=>{if(!dead)commandState.value=s;}});
    await game.start();if(dead)return;
    loaded.value=true;game.setBetting(props.betting,props.playing);game.setInputBlocked(showHelp.value || Boolean(activeMenu.value));game.bet=confirmBet;
    game.leave=()=>{clearTimeout(pollTimer);tableAbort.abort();return api.post('/baccarat/rooms/'+props.roomId+'/leave',{}).catch(()=>{});};
    emit('ready',game);pollTable();
    await nextTick();
    if(dead)return;
    handCamera=new HandCamera(video.value,{
      // Keep inference off the rendering thread and use CPU inference to avoid GPU contention.
      preferGPU:()=>false,
      onState:s=>{if(dead)return;cameraState.value=s;if(s!=='on'){handPresent.value=false;facePresent.value=false;}},
      onError:message=>{if(dead)return;cameraError.value=message;game.setCameraEnabled(false);},
      onResult:data=>{if(dead)return;if(data.points!==undefined){handPresent.value=!!data.points;handPoints.value=data.points||[];if(data.points)lastSeen=performance.now();}if(data.faceSampled)facePresent.value=!!data.face;if(data.inputFps!==undefined)fps.value=Math.round(data.inputFps||0);if(activeMenu.value)return;if(showHelp.value){if(tutorialCamera.value)helpDialog.value?.handFrame(data);}else game.handFrame(data);},
    });
    game.setHeadSettings({enabled:headEnabled.value,gain:headGain.value,reverse:headReverse.value});
    void toggleCamera();
    presenceTimer=setInterval(()=>{if(performance.now()-lastSeen>300)handPresent.value=false;},150);
  } catch(e) {if(!dead){error.value=e.message;game?.dispose();emit('error',e);}}
});
watch(()=>[props.playing,props.betting],()=>{game?.setBetting(props.betting,props.playing);if(handCamera)handCamera.paused=props.playing&&!tutorialCamera.value;},{deep:true});
watch([showHelp, activeMenu], ([help, menu]) => {
  game?.setInputBlocked(help || Boolean(menu));
  if (!help) setTutorialCamera(false);
});
function setTutorialCamera(enabled){
  tutorialCamera.value=enabled;
  if(handCamera)handCamera.paused=props.playing&&!enabled;
  if(enabled&&['off','error'].includes(cameraState.value))void toggleCamera();
}
watch([headEnabled,headGain,headReverse],()=>{game?.setHeadSettings({enabled:headEnabled.value,gain:headGain.value,reverse:headReverse.value});if(handCamera)handCamera.trackHead=headEnabled.value;});
watch(swapHand,v=>{if(handCamera)handCamera.swapHand=v;game?.cancelChip();});
function calibrate(){if(game?.calibrateHead())cameraError.value='';else cameraError.value='얼굴을 정면으로 보여준 뒤 다시 눌러주세요.';}
async function toggleCamera(){
  if(!handCamera||['permission','loading'].includes(cameraState.value))return;
  if(cameraState.value==='on'){handCamera.stop();game.setCameraEnabled(false);return;}
  cameraError.value='';handCamera.trackHead=headEnabled.value;handCamera.swapHand=swapHand.value;handCamera.paused=props.playing&&!tutorialCamera.value;game.setCameraEnabled(true);await handCamera.start();if(!dead&&handCamera.faceError)cameraError.value='고개 인식 모델을 불러오지 못했습니다. 손 조작은 사용할 수 있습니다.';
}
onBeforeUnmount(()=>{dead=true;clearTimeout(pollTimer);tableAbort.abort();clearInterval(presenceTimer);handCamera?.stop();game?.dispose();});
</script>

<style scoped>
.baccarat-game,.game-canvas { position:fixed;inset:0;background:#101816; }
.game-canvas :deep(canvas) { display:block;width:100%;height:100%;touch-action:none; }
.game-brand { position:fixed;top:92px;left:28px;display:grid;gap:5px;color:#cabb96;pointer-events:none; }
.game-brand span { font:22px Georgia;letter-spacing:7px; }.game-brand strong { font:10px sans-serif;letter-spacing:3px; }
.command-step{display:flex;gap:12px;align-items:center;flex-wrap:wrap;color:#f0d79d}.command-step b{font-size:12px}.command-step em{font:10px sans-serif;color:#a9d6b9}.command-step span{font-size:12px!important;color:#f1e1ba!important}
.look-buttons{display:flex;gap:4px}.look-buttons button{padding:6px 4px;font-size:10px;flex:1}
.hand-panel { position:fixed;right:24px;top:104px;z-index:38;display:grid;gap:8px;width:218px;padding:12px 16px;background:#17151aeb;border:1px solid #c5b48244;border-radius:12px;color:#d8d3be; }
.tracking { font-size:12px;color:#c5baa1; }.tracking.live { color:#8fe0ad; }
button { border:1px solid #bfaa734f;background:#302a25;color:#ecdfbe;border-radius:7px;padding:8px 12px;cursor:pointer; }button:disabled{opacity:.5;cursor:wait;}
.hand-panel small { color:#e7b5a9;font-size:11px; }
.game-instructions { position:fixed;left:28px;top:395px;bottom:auto;width:202px;box-sizing:border-box;max-width:18vw;display:grid;gap:5px;padding:10px 14px;color:#ece2c8;background:#141218e6;border-left:2px solid #bfa877;border-radius:5px;pointer-events:none; }
.game-instructions strong { font-size:13px; }.game-instructions span,.game-instructions small{font-size:11px;color:#b9c7bd;}.game-instructions button{pointer-events:auto;justify-self:start;margin-top:4px;}
.game-loading { position:fixed;inset:0;z-index:39;background:radial-gradient(ellipse at center,#19372b,#0d1411 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;color:#e7d5a6; }
.eyebrow{font-size:11px;letter-spacing:4px;}.game-loading h1{font-size:24px;font-weight:500;margin:0}.game-loading p{font-size:13px;color:#bccbbb;margin:0}.gauge{width:min(360px,70vw);height:6px;background:#33473b;border-radius:4px;overflow:hidden}.gauge i{display:block;height:100%;background:linear-gradient(90deg,#3eaa6d,#a1e0aa);transition:width .15s}.game-loading b{font-size:12px;color:#a1e0aa}
.help-button{border-color:#bfa777!important;color:#ead9b6!important}.hand-panel label{display:flex;gap:5px;align-items:center;font-size:11px}.hand-panel input[type=range]{width:80px;accent-color:#d7be81}.hand-panel details{font-size:11px}.hand-panel summary{cursor:pointer}.tracking-video.shown,.tracking-overlay{position:fixed;right:24px;top:480px;width:218px;height:164px;border:1px solid #bba27466;border-radius:8px;z-index:38;object-fit:contain;opacity:1;background:#09130f}.tracking-video.shown{transform:scaleX(-1)}.tracking-overlay{z-index:39;background:transparent;pointer-events:none}
.tracking-video { position:fixed;width:1px;height:1px;opacity:0;pointer-events:none; }
@media(max-width:800px){.hand-panel{right:12px;width:175px}.game-brand{left:12px}.game-instructions{left:12px;top:auto;bottom:225px;max-width:30vw}.game-instructions span{display:none}}
</style>
