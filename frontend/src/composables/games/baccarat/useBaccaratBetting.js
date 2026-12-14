import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { CHIP_DENOMS } from '../../../games/common/chips.js';
import { useAuthStore } from '../../../stores/auth';
import { sound } from '../../../utils/sound';
import { useBaccaratRoadmap } from './useBaccaratRoadmap.js';

export function useBaccaratBetting(props,emit){
  const activeChip=ref(500),betAmount=ref(0),selectedOption=ref(null),isMuted=ref(sound.isMuted());
  const auth = useAuthStore();
  const betNotice = ref('');
  const balance = computed(() => props.tableState?.chipBalance ?? auth.user?.chipBalance ?? 0);
  const insufficient = '배팅금이 모자랍니다.';
  const {baccaratRoadmap}=useBaccaratRoadmap(props);
  let nextPlacementStartsRound=false;
  watch(()=>props.tableState?.roundId,()=>{betAmount.value=0;selectedOption.value=null;betNotice.value='';nextPlacementStartsRound=false;});
  watch(()=>props.tableState?.myBet,bet=>{if(bet){betAmount.value=bet.betAmount;selectedOption.value=bet.betOption;}});
  watch(() => props.tableState?.phase, (phase, previous) => {
    if (previous !== 'BETTING' || !['REVEAL', 'RESULT'].includes(phase)
        || props.tableState?.myBet || !betAmount.value) return;
    betAmount.value = 0;
    selectedOption.value = null;
    betNotice.value = '베팅을 확정하지 않아 이번 판은 관전으로 처리됐습니다.';
  });
  const canPlay=computed(()=>!props.playing&&props.tableState?.phase==='BETTING'&&betAmount.value>0&&!!selectedOption.value);
  const setChip=value=>{if(!props.playing&&CHIP_DENOMS.some(c=>c.value===value))activeChip.value=value;};
  function placeChip({option,amount=activeChip.value}){
    if(props.playing||!['PLAYER','BANKER','TIE'].includes(option)||!CHIP_DENOMS.some(c=>c.value===amount))return false;
    const proposed = nextPlacementStartsRound || selectedOption.value !== option
      ? amount : Math.min(100000, betAmount.value + amount);
    if (proposed > balance.value) {
      betNotice.value = insufficient;
      return false;
    }
    if (proposed === betAmount.value && selectedOption.value === option) return false;
    betAmount.value = proposed;
    betNotice.value = '';
    nextPlacementStartsRound=false;selectedOption.value=option;sound.chipClick();return true;
  }
  function submitPlay(){if(!canPlay.value)return;if(betAmount.value>balance.value){betNotice.value=insufficient;return;}betNotice.value='';sound.dealOrSpin();emit('play',{betOption:selectedOption.value,betAmount:betAmount.value});}
  function resetBet(){if(props.playing)return;betAmount.value=0;selectedOption.value=null;}
  function toggleMute(){isMuted.value=sound.toggleMute();}
  watch(()=>props.playing,(now,was)=>{if(was&&!now)nextPlacementStartsRound=true;});
  watch([activeChip,betAmount,selectedOption],()=>emit('change',{unit:activeChip.value,amount:betAmount.value,option:selectedOption.value}),{immediate:true});
  function key(e){if(document.querySelector('dialog[open]')||e.defaultPrevented)return;if(['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)||e.target?.isContentEditable)return;if(e.code==='Escape')emit('stand-up');if(e.code==='Space'){e.preventDefault();submitPlay();}if(e.code==='KeyR')resetBet();}
  onMounted(()=>window.addEventListener('keydown',key));onBeforeUnmount(()=>window.removeEventListener('keydown',key));
  return {activeChip,betAmount,selectedOption,betNotice,balance,isMuted,baccaratRoadmap,CHIP_DENOMS,canPlay,setChip,placeChip,submitPlay,resetBet,toggleMute};
}
