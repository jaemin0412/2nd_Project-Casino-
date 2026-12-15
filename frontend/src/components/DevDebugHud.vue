<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';

const props = defineProps({
  playerState: {
    type: Object,
    default: () => ({ x: 0, y: 0, z: 0, feetY: 0, yaw: 0, roomId: '', roomName: '' }),
  },
  rooms: {
    type: Array,
    default: () => [],
  },
});

const emit = defineEmits(['switch-room', 'teleport', 'chip-updated', 'toggle-open']);

const isDev = import.meta.env.DEV;
const isOpen = ref(false);
const statusMsg = ref('F2로 열기/닫기');

const STORAGE_KEY = 'CASH-NO_dev_bookmarks_v1';
const allBookmarks = ref({});

const loadBookmarks = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    allBookmarks.value = raw ? JSON.parse(raw) : {};
  } catch {
    allBookmarks.value = {};
  }
};

const currentRoomBookmarks = computed(
  () => allBookmarks.value[props.playerState.roomId] || [],
);

const togglePanel = () => {
  isOpen.value = !isOpen.value;
  emit('toggle-open', isOpen.value);
};

const saveBookmark = () => {
  const roomId = props.playerState.roomId || 'default';
  const list = [...(allBookmarks.value[roomId] || [])];
  const label = `P${list.length + 1}`;
  list.push({
    label,
    x: Number(props.playerState.x.toFixed(2)),
    y: Number(props.playerState.y.toFixed(2)),
    z: Number(props.playerState.z.toFixed(2)),
  });
  allBookmarks.value = { ...allBookmarks.value, [roomId]: list };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(allBookmarks.value));
  statusMsg.value = `${label} 저장됨 (로컬)`;
};

const clearRoomBookmarks = () => {
  const roomId = props.playerState.roomId || 'default';
  const next = { ...allBookmarks.value };
  delete next[roomId];
  allBookmarks.value = next;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  statusMsg.value = '현재 방 북마크 초기화';
};

// rooms/*.js의 pos: [x, y, z] 형식에 맞춰 바로 붙여넣기 가능하게 복사
const copyFeetArray = async () => {
  const { x, feetY, z } = props.playerState;
  const text = `[${x.toFixed(2)}, ${feetY.toFixed(2)}, ${z.toFixed(2)}]`;
  await navigator.clipboard.writeText(text);
  statusMsg.value = `발 좌표 복사: ${text}`;
};

const copyEyeArray = async () => {
  const { x, y, z } = props.playerState;
  const text = `[${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}]`;
  await navigator.clipboard.writeText(text);
  statusMsg.value = `시선 좌표 복사: ${text}`;
};

const quickChargeChips = async (amount = 10000) => {
  try {
    statusMsg.value = '칩 충전 중...';
    const meRes = await fetch('/casino/api/auth/me', { credentials: 'include' });
    const meData = await meRes.json();
    const userId = meData?.data?.userId ?? meData?.data?.id;
    if (!userId) throw new Error('로그인이 필요합니다.');

    const res = await fetch('/casino/api/chips/charge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ userId, amount, memo: 'DEV_HUD_CHARGE' }),
    });
    const data = await res.json();
    if (!res.ok || data.success === false) throw new Error(data.message || '충전 실패');

    emit('chip-updated');
    statusMsg.value = `+${amount.toLocaleString()} 칩 충전 완료`;
  } catch (err) {
    statusMsg.value = `오류: ${err.message}`;
  }
};

const handleKeyDown = (e) => {
  if (e.key === 'F2') {
    e.preventDefault();
    togglePanel();
  }
};

onMounted(() => {
  if (!isDev) return;
  loadBookmarks();
  window.addEventListener('keydown', handleKeyDown);
});

onUnmounted(() => {
  if (isDev) window.removeEventListener('keydown', handleKeyDown);
});
</script>

<template>
  <div v-if="isDev" class="dev-hud">
    <button class="dev-toggle" @click="togglePanel">
      DEV (F2) {{ isOpen ? '▼' : '▲' }}
    </button>

    <div v-if="isOpen" class="dev-panel">
      <div class="sec">
        <div class="sec-head">
          <span>{{ playerState.roomName || 'ROOM' }} ({{ playerState.roomId }})</span>
        </div>
        <div class="coords">
          Eye: [{{ playerState.x.toFixed(2) }}, {{ playerState.y.toFixed(2) }}, {{ playerState.z.toFixed(2) }}]<br />
          FeetY: {{ playerState.feetY.toFixed(2) }} | Yaw: {{ playerState.yaw.toFixed(2) }}
        </div>
        <div class="grid" style="margin-top: 5px">
          <button @click="copyFeetArray">발 좌표 복사</button>
          <button @click="copyEyeArray">시선 좌표 복사</button>
        </div>
      </div>

      <div class="sec">
        <div class="sec-head"><span>방 즉시 이동 (ROOMS)</span></div>
        <div class="grid">
          <button
            v-for="room in rooms"
            :key="room.id"
            :class="{ active: room.id === playerState.roomId }"
            @click="emit('switch-room', room.id)"
          >
            {{ room.label }}
          </button>
        </div>
      </div>

      <div class="sec">
        <div class="sec-head">
          <span>현재 방 북마크</span>
          <div>
            <button class="mini" @click="saveBookmark">+저장</button>
            <button v-if="currentRoomBookmarks.length" class="mini" @click="clearRoomBookmarks">
              비우기
            </button>
          </div>
        </div>
        <div v-if="currentRoomBookmarks.length" class="grid">
          <button
            v-for="pt in currentRoomBookmarks"
            :key="pt.label"
            @click="emit('teleport', pt)"
          >
            {{ pt.label }}
          </button>
        </div>
      </div>

      <div class="sec">
        <button class="full" @click="quickChargeChips(10000)">내 계정 칩 +10,000</button>
      </div>

      <div class="status">{{ statusMsg }}</div>
    </div>
  </div>
</template>

<style scoped>
.dev-hud {
  position: fixed;
  top: 12px;
  right: 12px;
  z-index: 9999;
  font-family: Consolas, monospace;
  font-size: 12px;
  color: #e2e8f0;
  user-select: none;
}
.dev-toggle {
  background: rgba(15, 23, 42, 0.85);
  color: #38bdf8;
  border: 1px solid #334155;
  padding: 4px 10px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 700;
}
.dev-panel {
  margin-top: 6px;
  width: 260px;
  background: rgba(15, 23, 42, 0.92);
  border: 1px solid #334155;
  border-radius: 8px;
  padding: 10px;
  backdrop-filter: blur(6px);
}
.sec { margin-bottom: 10px; }
.sec-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #94a3b8;
  font-size: 11px;
  margin-bottom: 4px;
}
.coords {
  background: rgba(30, 41, 59, 0.85);
  padding: 6px;
  border-radius: 4px;
  color: #4ade80;
  line-height: 1.4;
}
.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
}
button {
  background: #1e293b;
  color: #f8fafc;
  border: 1px solid #475569;
  border-radius: 4px;
  padding: 5px 6px;
  cursor: pointer;
  font-size: 11px;
}
button:hover { background: #334155; border-color: #38bdf8; }
button.active { border-color: #f5d78e; color: #f5d78e; }
.mini { padding: 2px 6px; font-size: 10px; margin-left: 4px; }
.full { width: 100%; }
.status {
  border-top: 1px solid #334155;
  padding-top: 6px;
  color: #fbbf24;
  font-size: 11px;
}
</style>