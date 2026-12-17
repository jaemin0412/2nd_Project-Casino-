<template>
  <dialog ref="dialog" class="baccarat-help room-guide-frame" aria-labelledby="baccarat-help-title" @cancel.prevent="$emit('close')" @keydown.stop @click="backdrop">
    <header><div><small>CASH-NO · 게임 안내</small><h2 id="baccarat-help-title">칩을 놓고, 딜러의 결과를 기다리세요</h2></div><button autofocus aria-label="게임 설명 닫기" @click="$emit('close')">✕</button></header>
    <div ref="body" class="room-guide-body">
    <BaccaratTutorial v-if="tutorialOpen" ref="tutorial" :camera-state="cameraState" :camera-error="cameraError" :switch-target="switchTarget" @camera="$emit('tutorial-camera', $event)" />
    <template v-else>
    <ol>
      <li><b>맞힐 곳을 고르세요.</b> PLAYER와 BANKER 중 점수가 높은 쪽, 또는 무승부인 TIE에 베팅합니다. 모두 같은 두 패의 결과를 함께 봅니다. 누구든 어느 쪽이든 고를 수 있습니다.</li>
      <li><b>앞에 놓인 칩을 집으세요.</b> 손을 편 채 좌우로 손짓하면 100 · 500 · 1,000 · 5,000 중 하나를 선택합니다. 주먹을 쥐면 선택한 칩이 손에 생깁니다. 대표 칩은 자리에 남습니다.</li>
      <li><b>구역에 놓고 베팅 완료를 누르세요.</b> 칩을 집으면 좌우 손짓으로 PLAYER · TIE · BANKER를 고릅니다. 손을 폈다가 다시 주먹을 쥐면 그 구역에 칩을 놓습니다. 아래로 손짓하면 들고 있던 칩만 취소하고 칩 선택으로 돌아갑니다. 마우스로 칩을 끌어 놓거나 아래 버튼을 눌러도 됩니다.</li>
      <li><b>딜러가 자동으로 진행합니다.</b> 베팅은 최대 30초입니다. 참여자 모두 베팅 완료를 누르면 바로 공개합니다. 베팅하지 않은 사람은 그 판을 관전합니다.</li>
    </ol>
    <section><h3>우리 테이블의 한 판</h3><p>남은 카드 셔플 → 양쪽 두 장씩 뒷면 배분 → 첫 카드 한 장씩 공개 → 베팅 → 둘째 카드 공개 → 필요하면 셋째 카드 → 10초 결과 확인.</p><p>첫 카드를 보고 베팅하는 것은 이 게임의 전용 규칙입니다. 일반 카지노는 보통 카드를 공개하기 전에 베팅합니다.</p></section>
    <section><h3>점수는 9에 가까울수록 높아요</h3><p>A는 1점, 2~9는 숫자 그대로, 10·J·Q·K는 0점입니다. 합계의 끝 한 자리만 셉니다. 예: 8 + 7 = 15 → 5점.</p><p>처음 두 장이 8·9점이면 추가 카드는 없습니다. 그 외에는 정해진 셋째 카드 규칙을 서버가 계산합니다. 직접 카드를 뽑을 필요가 없습니다.</p></section>
    <section><h3>돌려받는 칩 <small>(원금 포함)</small></h3><p>PLAYER 적중: 2배 · BANKER 적중: 1.95배 · TIE 적중: 9배. 무승부일 때 PLAYER·BANKER 베팅은 원금을 돌려받습니다.</p><p>예: 1,000을 BANKER에 걸고 이기면 1,950을 돌려받습니다. 뱅커 승리 수익에 5% 수수료가 반영됩니다.</p></section>
    <section><h3>알아두면 편해요</h3><p>한 판에 한 구역에 베팅합니다. 같은 구역에 놓으면 누적되고, 다른 구역으로 바꾸면 새 칩 금액부터 시작합니다. 확정 전 R키로 취소할 수 있고, 최대 금액은 100,000입니다. 베팅 완료 후에는 바꿀 수 없습니다.</p><p>2덱 104장을 사용합니다. 쓴 카드는 제외하고 매 판 남은 카드만 섞습니다. 다음 판에 필요한 카드가 부족하면 새 2덱으로 시작합니다. 진행 중 입장하면 다음 판부터 베팅합니다. 앉은 좌석에 맞춰 시점과 개인 반투명 모니터가 배치됩니다. 공개 카드는 모니터에서 크게 확인할 수 있습니다.</p><p>입장하면 카메라가 자동으로 시작됩니다. 정면을 잠깐 유지하면 보정됩니다. 필요하면 정면 보정을 다시 누르세요. 고개의 작은 떨림은 무시하고 의도적으로 돌리면 옆 좌석까지 둘러봅니다. 고개는 시야를, 오른손은 명령 손짓으로 칩과 구역을 선택합니다. 좌우 손짓 한 번에 한 칸씩 움직이며, 손을 처음 위치로 되돌린 뒤 다음 손짓을 하세요. 게임 속 손 모양은 고정됩니다. 인식이 끊기면 들고 있던 칩은 취소되며 자동 베팅되지 않습니다. 마우스 드래그로 구역 밖에 놓아도 취소됩니다.</p></section>
    </template>
    </div>
    <footer>
      <div ref="switchTarget" class="room-guide-switch"></div>
      <button type="button" :class="{ 'tutorial-button': !tutorialOpen }" @click="toggleTutorial">{{ tutorialOpen ? '게임 설명으로 돌아가기' : '튜토리얼 시작' }}</button>
      <button type="button" @click="$emit('close')">닫기 (Esc)</button>
    </footer>
  </dialog>
</template>
<script setup>
import {nextTick,onMounted,onBeforeUnmount,ref} from 'vue';
import BaccaratTutorial from './BaccaratTutorial.vue';
import '../../../three/common/roomGuideFrame.css';
defineProps({cameraState:String,cameraError:String});
const tutorialOpen=ref(false),tutorial=ref(null),body=ref(null),switchTarget=ref(null);
defineExpose({handFrame:data=>tutorial.value?.handFrame(data)});
async function toggleTutorial(){
  tutorialOpen.value=!tutorialOpen.value;
  if(!tutorialOpen.value)emit('tutorial-camera',false);
  await nextTick();
  if(body.value)body.value.scrollTop=0;
  dialog.value?.querySelector('.tutorial button')?.focus();
}
const emit=defineEmits(['close','tutorial-camera']);const dialog=ref(null);let previous;
onMounted(()=>{previous=document.activeElement;dialog.value.showModal();});
onBeforeUnmount(()=>{dialog.value?.close();previous?.focus?.();});
function backdrop(e){if(e.target===dialog.value){const b=dialog.value.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)emit('close');}}
</script>
<style scoped>
.baccarat-help{position:fixed;width:min(700px,calc(100vw - 48px));max-height:80dvh;box-sizing:border-box;padding:25px 30px;border:1px solid #bca26c;border-radius:18px;background:#14251f;color:#e5ddc8;box-shadow:0 25px 90px #000b;font:14px/1.8 system-ui,sans-serif}.baccarat-help::backdrop{background:#050c0bd9;backdrop-filter:blur(5px)}header{display:flex;gap:20px;justify-content:space-between;align-items:start}header small{color:#bfa777;letter-spacing:2px}h2{font-size:20px;margin:6px 0 10px}h3{font-size:15px;color:#e5c990;margin:0}h3 small{font-weight:normal;font-size:12px}ol{padding-left:22px}li{padding:5px 0}li b{color:#f0ddb6}section{border-top:1px solid #c0aa6733;padding-top:16px;margin-top:18px}p{margin:6px 0;color:#bdcbbf}button{cursor:pointer;border:1px solid #c2a97477;border-radius:8px;background:#2d4034;color:#f1dfb6;padding:10px 15px}header button{flex-shrink:0}footer{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:20px;padding-top:14px;border-top:1px solid #c0aa6733}.tutorial-button{background:#dfc187;color:#1d2c22;font-weight:700}button:focus-visible{outline:3px solid #ead6a6;outline-offset:3px}
</style>
