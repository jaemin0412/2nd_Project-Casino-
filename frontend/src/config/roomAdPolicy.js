const AD_COOLDOWN = 3 * 60 * 1000;
const MIN_ROOM_MOVES = 3;
const FORCE_ROOM_MOVES = 5;
const AD_PROBABILITY = 0.7;

const STORAGE_KEY = 'cash-no-room-ad-policy-v1';

let state = {
  lastAdAt: Date.now(),
  moves: 0
};

try {
  const saved = JSON.parse(
    localStorage.getItem(STORAGE_KEY) || 'null'
  );

  if (
    saved &&
    Number.isFinite(saved.lastAdAt) &&
    Number.isInteger(saved.moves) &&
    saved.moves >= 0 &&
    saved.lastAdAt <= Date.now()
  ) {
    state = saved;
  }
} catch {
  // 저장소를 사용할 수 없으면 메모리 사용
}

function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(state)
    );
  } catch {
    // 저장 실패로 방 이동이 중단되지 않도록 처리
  }
}

saveState();

export function shouldShowRoomAd() {
  const now = Date.now();

  state.moves++;

  const elapsed = now - state.lastAdAt;

  const timeReady = elapsed >= AD_COOLDOWN;
  const movesReady = state.moves >= MIN_ROOM_MOVES;

  let showAd = false;

  if (timeReady && movesReady) {
    showAd =
      state.moves >= FORCE_ROOM_MOVES ||
      Math.random() < AD_PROBABILITY;
  }

  if (showAd) {
    state.lastAdAt = now;
    state.moves = 0;
  }

  saveState();

  return showAd;
}