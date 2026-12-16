import {ref} from 'vue';
import {formatResult} from '../../games/common/formatGameResult.js';

export function useGameSession({api,auth,sceneRef,notify,dispatchHudSync,sound,baccarat,getSlotMachineId,presentSlotResult}) {
let sessionEpoch = 0;
const activeGame = ref(null);

const activeRoom = ref(null);

const recentRounds = ref([]);

const playing = ref(false);

const lastResult = ref(null);
const baccaratTable = ref(null);
let lastSettledBaccarat=null;
function handleBaccaratState(state){
  if(activeGame.value!=='BACCARAT')return;
  baccaratTable.value=state;
  playing.value=state.phase!=='BETTING'||!state.eligible||!!state.myBet;
  if(state.connectionError)return;
  if (auth.user && Number.isFinite(state.chipBalance) && auth.user.chipBalance !== state.chipBalance) {
    auth.user.chipBalance = state.chipBalance;
    dispatchHudSync(state.chipBalance);
  }
  recentRounds.value=state.recentRounds||[];
  if(state.phase==='SHUFFLING')lastResult.value=null;
  if(state.phase==='RESULT'&&state.result&&lastSettledBaccarat!==state.roundId){
    lastSettledBaccarat=state.roundId;
    lastResult.value=state.myBet?formatResult('BACCARAT',{bet:state.myBet,result:state.result}):{parsed:state.result,isWin:false,payout:0,headline:state.result.winner+' · 관전'};
    if(state.myBet){if(lastResult.value.isWin)sound.win();else sound.lose();}
    const epoch=sessionEpoch;
    auth.fetchMe().then(()=>{if(epoch===sessionEpoch)dispatchHudSync(auth.user?.chipBalance);}).catch(()=>{});
  }
}

async function refreshRoomState(roomId, epoch = sessionEpoch) {
  try {
    const res = await api.get(`/rooms/${roomId}/state`, { params: { recentLimit: activeGame.value === 'BACCARAT' ? 48 : 12 } });
    if (epoch === sessionEpoch && activeRoom.value?.roomId === roomId) {
      recentRounds.value = res.data.data?.recentRounds || [];
    }
  } catch {
    if (epoch === sessionEpoch) recentRounds.value = [];
  }
}

async function handleSelectTable(gameCode, zonePosition) {
  const enterEpoch = ++sessionEpoch;
  playing.value = false;
  try {
    let room;
    if(gameCode==='BACCARAT'){
      const seatId=sceneRef.value?.captureView?.()?.seatId||'';
      const match=/^baccarat-player-([0-9]+)$/.exec(seatId);
      const preferredSeat=match?Number(match[1]):5;
      const response=await api.post('/baccarat/join',{preferredSeat});room=response.data.data;
    }else{
    const listRes = await api.get('/rooms', { params: { gameCode, status: 'OPEN' } });
    room = (listRes.data.data || []).find((r) => !r.isPrivate);

    if (!room) {
      const createRes = await api.post('/rooms', {
        gameCode,
        roomName: `CASH-NO ${gameCode} Main Table`,
        ...(gameCode === 'BACCARAT' ? {maxPlayers:10} : {}),
      });
      room = createRes.data.data;
    }

    try {
      await api.post(`/rooms/${room.roomId}/join`, {});
    } catch {
      // 이미 해당 방에 착석한 상태면 그대로 진행
    }
    }

    if (enterEpoch !== sessionEpoch) return;
    if (gameCode === 'ROULETTE') {
      const seated = await sceneRef.value?.seatRoulette();
      if (enterEpoch !== sessionEpoch) return;
      if (!seated) throw new Error('룰렛 테이블에 착석하지 못했습니다.');
    }
    if (gameCode === 'SLOT') {
      const seated = await sceneRef.value?.seatSlot(getSlotMachineId?.(), zonePosition);
      if (enterEpoch !== sessionEpoch) return;
      if (!seated) {
        try { await api.post('/rooms/' + room.roomId + '/leave', {}); } catch {}
        throw new Error('선택한 슬롯 기계에 착석하지 못했습니다.');
      }
    }
    if(gameCode === 'BACCARAT')baccarat.capture();
    activeGame.value = gameCode;
    activeRoom.value = room;
    lastResult.value = null;
    sceneRef.value?.pauseWalk();
    if (gameCode === 'BACCARAT') {
      playing.value = true; // Block betting until the table and camera are ready.
      await baccarat.enter();
      if (enterEpoch !== sessionEpoch) return;
    }
    await refreshRoomState(room.roomId);
    if (enterEpoch === sessionEpoch && gameCode !== 'BACCARAT') playing.value = false;
  } catch (err) {
    if (enterEpoch !== sessionEpoch) return;
    playing.value = false;
    if (gameCode === 'BACCARAT') { activeGame.value = null; activeRoom.value = null; }
    notify(err.response?.data?.message || err.message || '테이블 입장에 실패했습니다.');
    sceneRef.value?.resumeWalk();
  }
}

async function handleStandUp() {
  const leaveEpoch = ++sessionEpoch;
  const roomId = activeRoom.value?.roomId;
  if(activeGame.value === 'BACCARAT'){baccarat.get()?.leave?.();baccarat.leave();baccaratTable.value=null;}
  if (activeGame.value === 'ROULETTE') sceneRef.value?.rouletteRound('stopSpin');
  if (activeGame.value === 'SLOT') sceneRef.value?.slotRound('cancelSlot');
  activeGame.value = null;
  activeRoom.value = null;
  recentRounds.value = [];
  lastResult.value = null;
  playing.value = false;
  // Clear the local session first so no new bet can start while leave is pending.
  if (roomId != null) {
    try { await api.post('/rooms/' + roomId + '/leave', {}); } catch {}
  }
  if (leaveEpoch === sessionEpoch) sceneRef.value?.resumeWalk();
}

async function handlePlay({ betOption, betAmount, bets }) {
  if (!activeRoom.value || !activeGame.value || playing.value) return;
  const playEpoch = sessionEpoch;
  const gameCode = activeGame.value;
  if(gameCode==='BACCARAT'){
    playing.value=true;
    try{await baccarat.get()?.bet({betOption,betAmount});await auth.fetchMe();if(playEpoch===sessionEpoch)dispatchHudSync(auth.user?.chipBalance);}
    catch(e){if(playEpoch===sessionEpoch){notify(e.response?.data?.message||e.message||'베팅에 실패했습니다.');if(baccaratTable.value)handleBaccaratState(baccaratTable.value);}}
    return;
  }
  playing.value = true;
  lastResult.value = null;
  if(gameCode === 'BACCARAT')baccarat.get()?.prepare();
  else if (gameCode === 'ROULETTE') sceneRef.value?.rouletteRound('startSpin');
  else if (gameCode === 'SLOT') sceneRef.value?.slotRound('startSlot');
  else sceneRef.value?.triggerPlayAnimation?.(activeGame.value);

  const stake = gameCode === 'ROULETTE' && bets?.length
    ? (bets.length === 1 ? bets[0] : { bets })
    : { betOption, betAmount };
  try {
    const [res] = await Promise.all([
      api.post('/games/play', {
        roomId: activeRoom.value.roomId,
        gameCode: activeGame.value,
        ...stake,
        ...(gameCode === 'SLOT' ? { slotMachineId: getSlotMachineId?.() } : {}),
      }),
      new Promise((resolve) => setTimeout(resolve, 1300)),
    ]);

    if (playEpoch !== sessionEpoch) return;
    
    const resData = res.data.data || {};
    const formatted = formatResult(activeGame.value, resData);
    if (gameCode === 'SLOT') {
      await presentSlotResult?.(formatted.parsed);
      if (playEpoch !== sessionEpoch) return;
    }
    if (gameCode === 'BACCARAT' && formatted.parsed) {
      await baccarat.get()?.present(formatted.parsed);
      if (playEpoch !== sessionEpoch) return;
    }
    if (gameCode === 'ROULETTE') {
      await sceneRef.value?.rouletteRound('showResult', formatted.parsed?.winningNumber, () => {
        if (playEpoch === sessionEpoch) lastResult.value = formatted;
      });
      if (playEpoch !== sessionEpoch) return;
    }
    lastResult.value = formatted;

    if (formatted.isWin) sound.win();
    else sound.lose();

    await Promise.all([
      auth.fetchMe(),
      refreshRoomState(activeRoom.value.roomId),
    ]);

    if (playEpoch !== sessionEpoch) return;

    // 게임 결과 직후 모달을 닫기 전에도 우측 상단 HUD와 상단 바를 즉시 동기화
    const latestBalance =
      auth.user?.chipBalance ?? resData.chipBalance ?? resData.afterBalance;
    dispatchHudSync(latestBalance);
  } catch (err) {
    if (playEpoch !== sessionEpoch) return;     
    if (gameCode === 'BACCARAT') baccarat.get()?.cancel();
    if (gameCode === 'ROULETTE') sceneRef.value?.rouletteRound('stopSpin');
    if (gameCode === 'SLOT') sceneRef.value?.slotRound('cancelSlot');
    notify(err.response?.data?.message || '베팅 처리에 실패했습니다.');
  } finally {
    if (playEpoch === sessionEpoch) playing.value = false;
  }
}
return {baccaratTable,handleBaccaratState,activeGame,activeRoom,recentRounds,playing,lastResult,refreshRoomState,handleSelectTable,handleStandUp,handlePlay};
}
