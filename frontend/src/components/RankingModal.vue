<script setup>
import { ref, onMounted, watch } from 'vue';
import api from '../api';
import { formatTabletNumber } from './tablet/formatTabletNumber.js';
import { useAuthStore } from '../stores/auth';

const emit = defineEmits(['close', 'toast']);
const auth = useAuthStore();

const tab = ref('live'); // 'live' | 'stats'
const metricType = ref('BALANCE');
const rankings = ref([]);
const myStats = ref([]);
const loading = ref(false);

const METRICS = [
  { code: 'BALANCE', label: '보유 칩' },
  { code: 'PROFIT', label: '누적 순이익' },
  { code: 'WAGERED', label: '누적 베팅' },
  { code: 'WINS', label: '총 승리' },
  { code: 'MAX_WIN', label: '최고 당첨' },
];

async function fetchRankings() {
  loading.value = true;
  try {
    const res = await api.get('/ranks/live', {
      params: { metricType: metricType.value, limit: 15 },
    });
    rankings.value = res.data.data || [];
  } catch (err) {
    emit('toast', err.response?.data?.message || '랭킹 조회에 실패했습니다.');
  } finally {
    loading.value = false;
  }
}

async function fetchMyStats() {
  loading.value = true;
  try {
    const res = await api.get(`/ranks/stats/${auth.user.userId}`);
    myStats.value = res.data.data || [];
  } catch (err) {
    emit('toast', err.response?.data?.message || '내 전적 조회에 실패했습니다.');
  } finally {
    loading.value = false;
  }
}

watch(metricType, () => {
  if (tab.value === 'live') fetchRankings();
});

watch(tab, (next) => {
  if (next === 'live') fetchRankings();
  else fetchMyStats();
});

function formatMetricValue(row) {
  return formatTabletNumber(row.scoreValueText ?? row.scoreValue ?? row.metricValue ?? row.score ?? row.chipBalance);
}

function getRankIcon(idx) {
  if (idx === 0) return '🥇';
  if (idx === 1) return '🥈';
  if (idx === 2) return '🥉';
  return `#${idx + 1}`;
}

onMounted(fetchRankings);
</script>

<template>
  <div class="modal-backdrop" @click.self="$emit('close')">
    <div class="rank-card">
      <div class="modal-header">
        <h3>🏆 HALL OF FAME & MY STATS</h3>
        <button class="close-btn" @click="$emit('close')">✕</button>
      </div>

      <div class="top-tabs">
        <button :class="{ active: tab === 'live' }" @click="tab = 'live'">실시간 랭킹</button>
        <button :class="{ active: tab === 'stats' }" @click="tab = 'stats'">내 게임 전적</button>
      </div>

      <!-- 실시간 랭킹 -->
      <template v-if="tab === 'live'">
        <div class="metric-filters">
          <button
            v-for="m in METRICS"
            :key="m.code"
            :class="{ active: metricType === m.code }"
            @click="metricType = m.code"
          >
            {{ m.label }}
          </button>
        </div>

        <div v-if="loading" class="empty-state">불러오는 중...</div>
        <div v-else class="rank-list">
          <div
            v-for="(row, idx) in rankings"
            :key="row.userId || idx"
            class="rank-row"
            :class="{ me: row.userId === auth.user?.userId }"
          >
            <span class="rank-pos">{{ getRankIcon(idx) }}</span>
            <span
              class="vip-pill"
              :style="{ borderColor: row.badgeColor || '#d4af37', color: row.badgeColor || '#d4af37' }"
            >
              {{ row.vipTierCode || `LV.${row.vipTierLevel ?? 1}` }}
            </span>
            <span class="rank-nick">{{ row.nickname }}</span>
            <strong class="rank-val">{{ formatMetricValue(row) }}</strong>
          </div>
          <div v-if="!rankings.length" class="empty-state">랭킹 데이터가 없습니다.</div>
        </div>
      </template>

      <!-- 내 게임 전적 -->
      <template v-else>
        <div v-if="loading" class="empty-state">불러오는 중...</div>
        <div v-else class="stats-grid">
          <div v-for="st in myStats" :key="st.gameCode" class="stat-box">
            <div class="stat-game">{{ st.gameCode }}</div>
            <div class="stat-line">
              <span>총 플레이 / 승리</span>
              <strong>{{ st.totalPlays ?? 0 }}회 / {{ st.winCount ?? 0 }}승</strong>
            </div>
            <div class="stat-line">
              <span>승률</span>
              <strong>
                {{ st.totalPlays ? ((st.winCount / st.totalPlays) * 100).toFixed(1) : '0.0' }}%
              </strong>
            </div>
            <div class="stat-line">
              <span>누적 베팅</span>
              <strong>{{ (st.totalWagered ?? 0).toLocaleString() }}</strong>
            </div>
            <div class="stat-line">
              <span>누적 당첨금</span>
              <strong>{{ (st.totalPayout ?? 0).toLocaleString() }}</strong>
            </div>
            <div class="stat-line">
              <span>최고 단일 당첨</span>
              <strong class="gold">{{ (st.maxSingleWin ?? 0).toLocaleString() }}</strong>
            </div>
          </div>
          <div v-if="!myStats.length" class="empty-state">아직 플레이한 게임 전적이 없습니다.</div>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.72);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 95;
}
.rank-card {
  width: min(640px, calc(100vw - 32px));
  max-height: 82vh;
  padding: 22px 24px;
  border-radius: 16px;
  background: #0f151e;
  border: 1px solid rgba(212, 175, 55, 0.45);
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.modal-header h3 {
  margin: 0;
  color: #f5d77f;
  letter-spacing: 1px;
}
.close-btn {
  background: transparent;
  border: none;
  color: #94a3b8;
  font-size: 20px;
  cursor: pointer;
}
.top-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.top-tabs button {
  padding: 10px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.04);
  color: #cbd5e1;
  font-weight: 600;
  cursor: pointer;
}
.top-tabs button.active {
  border-color: #d4af37;
  background: rgba(212, 175, 55, 0.2);
  color: #fef08a;
}
.metric-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.metric-filters button {
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: transparent;
  color: #94a3b8;
  font-size: 12px;
  cursor: pointer;
}
.metric-filters button.active {
  border-color: #f5d77f;
  color: #f5d77f;
  background: rgba(212, 175, 55, 0.14);
}
.rank-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
}
.rank-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
}
.rank-row.me {
  border-color: #d4af37;
  background: rgba(212, 175, 55, 0.14);
}
.rank-pos {
  width: 34px;
  font-weight: 800;
  text-align: center;
}
.vip-pill {
  padding: 2px 7px;
  font-size: 10px;
  font-weight: 700;
  border: 1px solid;
  border-radius: 999px;
}
.rank-nick {
  flex: 1;
  color: #f8fafc;
  font-size: 14px;
}
.rank-val {
  color: #facc15;
  font-size: 15px;
}
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 12px;
  overflow-y: auto;
}
.stat-box {
  padding: 14px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(212, 175, 55, 0.25);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.stat-game {
  font-weight: 800;
  color: #f5d77f;
  font-size: 15px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 6px;
}
.stat-line {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: #94a3b8;
}
.stat-line strong {
  color: #f8fafc;
}
.stat-line strong.gold {
  color: #facc15;
}
.empty-state {
  text-align: center;
  padding: 36px 0;
  color: #94a3b8;
  font-size: 14px;
}
</style>