import {ref} from 'vue';
import {formatResult} from '../../games/common/formatGameResult.js';
export function useGameSession({api,auth,sceneRef,notify,dispatchHudSync,sound}) {
const activeGame = ref(null);

const activeRoom = ref(null);

const recentRounds = ref([]);

const playing = ref(false);

const lastResult = ref(null);

async function refreshRoomState(roomId) {
  try {
    const res = await api.get(`/rooms/${roomId}/state`, { params: { recentLimit: 12 } });
    recentRounds.value = res.data.data?.recentRounds || [];
  } catch {
    recentRounds.value = [];
  }
}

async function handleSelectTable(gameCode) {
  try {
    const listRes = await api.get('/rooms', { params: { gameCode, status: 'OPEN' } });
    let room = (listRes.data.data || []).find((r) => !r.isPrivate);

    if (!room) {
      const createRes = await api.post('/rooms', {
        gameCode,
        roomName: `Aureum ${gameCode} Main Table`,
      });
      room = createRes.data.data;
    }

    try {
      await api.post(`/rooms/${room.roomId}/join`, {});
    } catch {
      // 이미 해당 방에 착석한 상태면 그대로 진행
    }

    activeGame.value = gameCode;
    activeRoom.value = room;
    lastResult.value = null;
    sceneRef.value?.pauseWalk();
    await refreshRoomState(room.roomId);
  } catch (err) {
    notify(err.response?.data?.message || '테이블 입장에 실패했습니다.');
    sceneRef.value?.resumeWalk();
  }
}

async function handleStandUp() {
  if (activeRoom.value) {
    try {
      await api.post(`/rooms/${activeRoom.value.roomId}/leave`, {});
    } catch {
      // 퇴장 오류 무시
    }
  }
  activeGame.value = null;
  activeRoom.value = null;
  recentRounds.value = [];
  lastResult.value = null;
  sceneRef.value?.resumeWalk();
}

async function handlePlay({ betOption, betAmount }) {
  if (!activeRoom.value || !activeGame.value || playing.value) return;
  playing.value = true;
  lastResult.value = null;
  sceneRef.value?.triggerPlayAnimation?.(activeGame.value);

  try {
    const [res] = await Promise.all([
      api.post('/games/play', {
        roomId: activeRoom.value.roomId,
        gameCode: activeGame.value,
        betOption,
        betAmount,
      }),
      new Promise((resolve) => setTimeout(resolve, 1300)),
    ]);

    const resData = res.data.data || {};
    const formatted = formatResult(activeGame.value, resData);
    lastResult.value = formatted;

    if (formatted.isWin) sound.win();
    else sound.lose();

    await Promise.all([
      auth.fetchMe(),
      refreshRoomState(activeRoom.value.roomId),
    ]);

    // 게임 결과 직후 모달을 닫기 전에도 우측 상단 HUD와 상단 바를 즉시 동기화
    const latestBalance =
      auth.user?.chipBalance ?? resData.chipBalance ?? resData.afterBalance;
    dispatchHudSync(latestBalance);
  } catch (err) {
    notify(err.response?.data?.message || '베팅 처리에 실패했습니다.');
  } finally {
    playing.value = false;
  }
}
return {activeGame,activeRoom,recentRounds,playing,lastResult,refreshRoomState,handleSelectTable,handleStandUp,handlePlay};
}