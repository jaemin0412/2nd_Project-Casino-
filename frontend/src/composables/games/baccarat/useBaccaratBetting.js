import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { CHIP_DENOMS } from '../../../games/common/chips.js';
import { sound } from '../../../utils/sound';
import { useBaccaratRoadmap } from './useBaccaratRoadmap.js';

export function useBaccaratBetting(props,emit){
  const activeChip=ref(500),betAmount=ref(0),selectedOption=ref(null),isMuted=ref(sound.isMuted());
  const {baccaratRoadmap}=useBaccaratRoadmap(props);
  let nextPlacementStartsRound=false;
  watch(()=>props.tableState?.roundId,()=>{betAmount.value=0;selectedOption.value=null;nextPlacementStartsRound=false;});
  watch(()=>props.tableState?.myBet,bet=>{if(bet){betAmount.value=bet.betAmount;selectedOption.value=bet.betOption;}});
  const canPlay=computed(()=>!props.playing&&betAmount.value>0&&!!selectedOption.value);
  const setChip=value=>{if(!props.playing&&CHIP_DENOMS.some(c=>c.value===value))activeChip.value=value;};
  function placeChip({option,amount=activeChip.value}){
    if(props.playing||!['PLAYER','BANKER','TIE'].includes(option)||!CHIP_DENOMS.some(c=>c.value===amount))return false;
    if(nextPlacementStartsRound||selectedOption.value!==option)betAmount.value=amount;
    else betAmount.value=Math.min(100000,betAmount.value+amount);
    nextPlacementStartsRound=false;selectedOption.value=option;sound.chipClick();return true;
  }
  function submitPlay(){if(!canPlay.value)return;sound.dealOrSpin();emit('play',{betOption:selectedOption.value,betAmount:betAmount.value});}
  function resetBet(){if(props.playing)return;betAmount.value=0;selectedOption.value=null;}
  function toggleMute(){isMuted.value=sound.toggleMute();}
  watch(()=>props.playing,(now,was)=>{if(was&&!now)nextPlacementStartsRound=true;});
  watch([activeChip,betAmount,selectedOption],()=>emit('change',{unit:activeChip.value,amount:betAmount.value,option:selectedOption.value}),{immediate:true});
  function key(e){if(document.querySelector('dialog[open]')||e.defaultPrevented)return;if(['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)||e.target?.isContentEditable)return;if(e.code==='Escape')emit('stand-up');if(e.code==='Space'){e.preventDefault();submitPlay();}if(e.code==='KeyR')resetBet();}
  onMounted(()=>window.addEventListener('keydown',key));onBeforeUnmount(()=>window.removeEventListener('keydown',key));
  return {activeChip,betAmount,selectedOption,isMuted,baccaratRoadmap,CHIP_DENOMS,canPlay,setChip,placeChip,submitPlay,resetBet,toggleMute};
}
