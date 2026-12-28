<script setup>
import { computed, ref, watch } from 'vue';
import api from '../../api';
import { formatTabletNumber as number } from './formatTabletNumber.js';

const props = defineProps({ mode: String, user: Object });
const emit = defineEmits(['navigate', 'profile-loaded']);
const rows = ref([]);
const profile = ref(null);
const stats = ref(null);
const tiers = ref(null);
const updated = ref(null);
const equipped = ref(null);
const ledger = ref(null);
const activity = ref(null);
const missions = ref(null);
const seoulDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });
const history = computed(() => {
  if (!ledger.value) return [];
  const earliest = seoulDay.format(Date.now() - 6 * 86400000);
  const byDay = new Map();
  for (const row of ledger.value) {
    const time = new Date(row.createdAt ?? '').getTime();
    const balance = toInteger(numeric(row, 'balanceAfter'));
    if (!Number.isFinite(time) || balance == null) continue;
    const day = seoulDay.format(time);
    if (day < earliest || byDay.has(day)) continue;
    byDay.set(day, balance);
  }
  const points = [...byDay].sort(([left], [right]) => left.localeCompare(right));
  const max = points.reduce((largest, [, value]) => value > largest ? value : largest, 0n);
  return points.map(([day, balance]) => ({
    day, balance, ratio: max && balance > 0n ? Number(balance * 100n / max) : 0,
  }));
});
const latestGames = computed(() => (stats.value ?? []).filter(row => row.updatedAt)
  .slice().sort((a,b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0,3));
const completeMissions = computed(() => (missions.value ?? []).filter(item => Number(item.progress) >= Number(item.target)).length);
const secondaryError = ref(false);
const toInteger = value => ((typeof value === 'string' && /^-?\d+$/.test(value)) || Number.isSafeInteger(value)) ? BigInt(value) : null;
const loading = ref(false);
const failed = ref(false);
const retry = ref(0);
const filter = ref('');
const metric = ref('BALANCE');
const rankGame = ref('BACCARAT');
const minimumPlays = ref(20);
const rankedGames = { BACCARAT: '바카라', BLACKJACK: '블랙잭', ROULETTE: '룰렛', DICE: '주사위', SLOT: '슬롯', POKER: '포커 통합' };
const metrics = { BALANCE: '보유 칩', PROFIT: '누적 순이익', WAGERED: '누적 베팅', WINS: '총 승리', MAX_WIN: '최고 당첨', WIN_RATE: '게임별 승률' };
const headings = { HOME: '홈', PROFILE: '내 프로필', RANKING: '명예의 전당', STATS: '게임 전적', TRANSACTIONS: '칩 거래내역' };
const games = { BACCARAT: '바카라', BLACKJACK: '블랙잭', ROULETTE: '룰렛', DICE: '주사위', SLOT: '슬롯', HOLDEM: '홀덤', SEOTDA: '섯다', SEVEN_CARD: '세븐포커' };
const filtered = computed(() => filter.value ? rows.value.filter(row => row.txType === filter.value) : rows.value);
const txTypes = computed(() => [...new Set(rows.value.map(row => row.txType).filter(Boolean))]);
const me = computed(() => profile.value ?? props.user);
const summary = computed(() => {
  if (!stats.value?.length) return null;
  const result = { plays: 0n, wins: 0n, best: 0n };
  for (const row of stats.value) {
    const plays = toInteger(row.totalPlays);
    const wins = toInteger(row.winCount);
    const best = toInteger(numeric(row, 'maxSingleWin'));
    if (plays == null || wins == null || best == null) return null;
    result.plays += plays;
    result.wins += wins;
    if (best > result.best) result.best = best;
  }
  return result;
});
const vipProgress = computed(() => {
  if (!tiers.value || !me.value?.vipTierLevel) return null;
  const level = me.value.vipTierLevel;
  const current = tiers.value.find(tier => tier.tierLevel === level);
  const next = tiers.value.filter(tier => tier.tierLevel > level).sort((a, b) => a.tierLevel - b.tierLevel)[0];
  const wagered = toInteger(numeric(me.value, 'totalWagered'));
  const minimum = toInteger(current?.minWagered);
  const target = toInteger(next?.minWagered);
  if (!next || wagered == null || minimum == null || target == null || target <= minimum) return null;
  const progress = Number((wagered - minimum) * 1000n / (target - minimum)) / 10;
  return { name: next.tierName, percent: Math.max(0, Math.min(100, progress)) };
});
function numeric(row, field) {
  return row?.[field + 'Text'] ?? row?.[field];
}
function rate(plays, wins) {
  return Number(plays) > 0 ? (Number(wins) / Number(plays) * 100).toFixed(1) + '%' : '—';
}
function date(value) {
  const timestamp = new Date(value ?? '');
  return Number.isNaN(timestamp.getTime()) ? '—' : timestamp.toLocaleString('ko-KR');
}

watch(() => [props.mode, props.user?.userId, metric.value, retry.value, rankGame.value, minimumPlays.value], async ([mode, id, selected, _refresh, game, minimum], _old, cleanup) => {
  const request = new AbortController();
  cleanup(() => request.abort());
  rows.value = [];
  profile.value = null;
  failed.value = false;
  stats.value = tiers.value = equipped.value = updated.value = ledger.value = missions.value = activity.value = null;
  secondaryError.value = false;
  loading.value = true;
  try {
    if (mode !== 'RANKING' && id == null) throw new Error('No session');
    const urls = {
      HOME: '/auth/me', PROFILE: '/auth/me', RANKING: '/ranks/live',
      STATS: '/ranks/stats/' + encodeURIComponent(id),
      TRANSACTIONS: '/chips/transactions/' + encodeURIComponent(id),
    };
    const winRate = mode === 'RANKING' && selected === 'WIN_RATE';
    const params = winRate ? { gameCode: game, minimumPlays: minimum, limit: 30 }
      : mode === 'RANKING' ? { metricType: selected, limit: 30 } : undefined;
    const { data } = await api.get(winRate ? '/ranks/win-rate' : urls[mode], { params, signal: request.signal });
    if (request.signal.aborted) return;
    if (data?.success !== true || data.data == null) throw new Error('Invalid response');
    if (mode === 'HOME' || mode === 'PROFILE') {
      profile.value = data.data;
      emit('profile-loaded', data.data);
      const reads = [
        ['/ranks/stats/' + encodeURIComponent(id), stats, Array.isArray],
        ['/chips/vip-tiers', tiers, Array.isArray],
        ['/skins', equipped, value => Array.isArray(value?.items)],
      ];
      if (mode === 'HOME') reads.push(
        ['/chips/transactions/' + encodeURIComponent(id), ledger, Array.isArray],
        ['/chips/missions', missions, Array.isArray],
        ['/ranks/me/activity', activity, value => Array.isArray(value?.recentResults)],
      );
      for (const [url, dest, valid] of reads) {
        void api.get(url, { signal: request.signal }).then(({ data: payload }) => {
          if (request.signal.aborted) return;
          if (payload?.success !== true || !valid(payload.data)) throw new Error('Invalid response');
          dest.value = payload.data;
        }).catch(() => {
          if (!request.signal.aborted) secondaryError.value = true;
        });
      }
    } else {
      if (!Array.isArray(data.data)) throw new Error('Invalid list');
      rows.value = data.data;
      updated.value = new Date();
    }
  } catch {
    if (!request.signal.aborted) failed.value = true;
  } finally {
    if (!request.signal.aborted) loading.value = false;
  }
}, { immediate: true });
</script>

<template>
  <section class="os-page">
    <h2>{{ headings[mode] }}</h2>
    <div v-if="mode === 'RANKING'" class="os-filters" aria-label="랭킹 기준">
      <button v-for="(label, code) in metrics" :key="code" :aria-pressed="metric === code" @click="metric = code">{{ label }}</button>
      <button @click="retry++">새로고침</button>
    </div>
    <div v-if="mode === 'RANKING' && metric === 'WIN_RATE'" class="os-filters">
      <label>게임 <select v-model="rankGame"><option v-for="(name, code) in rankedGames" :key="code" :value="code">{{ name }}</option></select></label>
      <label>최소 경기 수 <select v-model.number="minimumPlays"><option :value="5">5판</option><option :value="20">20판</option><option :value="50">50판</option></select></label>
    </div>
    <p v-if="loading" role="status">불러오는 중…</p>
    <p v-else-if="failed" role="alert">데이터에 연결하지 못했어요. <button @click="retry++">다시 시도</button></p>
    <template v-else-if="mode === 'HOME' || mode === 'PROFILE'">
      <div class="os-profile">
        <strong>{{ me?.nickname || '—' }}</strong>
        <span>{{ me?.vipTierName || me?.vipTierCode || '—' }}</span>
      </div>
      <dl v-if="mode === 'PROFILE'" class="os-metrics">
        <div><dt>가입일</dt><dd>{{ date(me?.createdAt) }}</dd></div>
        <div><dt>장착 스킨</dt><dd>{{ equipped ? equipped.items.find(item => item.equipped)?.itemName || '기본 외형' : '—' }}</dd></div>
      </dl>
      <dl class="os-metrics">
        <div v-if="mode === 'HOME' && activity"><dt>{{ activity.externalResultsAvailable ? '오늘 게임 순이익' : '오늘 테이블 게임 순이익' }}</dt><dd>{{ number(activity.dailyGameProfitText) }}</dd></div>
        <div><dt>보유 칩</dt><dd>{{ number(numeric(me, 'chipBalance')) }}</dd></div>
        <div><dt>누적 베팅</dt><dd>{{ number(numeric(me, 'totalWagered')) }}</dd></div>
        <div><dt>누적 순이익</dt><dd>{{ number(numeric(me, 'totalProfit')) }}</dd></div>
      </dl>
      <div v-if="vipProgress" class="os-vip-progress">
        <label for="os-vip-progress">다음 등급 {{ vipProgress.name }} · {{ vipProgress.percent }}%</label>
        <progress id="os-vip-progress" :value="vipProgress.percent" max="100" />
      </div>
      <dl v-if="summary" class="os-metrics">
        <div><dt>누적 플레이</dt><dd>{{ number(summary.plays) }}판</dd></div>
        <div><dt>전체 승률</dt><dd>{{ rate(summary.plays, summary.wins) }}</dd></div>
        <div><dt>최고 단일 당첨</dt><dd>{{ number(summary.best) }}</dd></div>
      </dl>
      <p v-if="secondaryError" role="status">일부 정보를 불러오지 못했어요. <button @click="retry++">다시 시도</button></p>
      <template v-if="mode === 'HOME'">
        <div v-if="activity" class="os-stat os-home-block">
          <h3>최근 게임 결과</h3>
          <p v-if="!activity.externalResultsAvailable">이 서버에서는 외부 정산 기록을 조회할 수 없어요.</p>
          <p v-if="!activity.recentResults.length">아직 결과 기록이 없습니다.</p>
          <ul v-else class="os-ledger">
            <li v-for="result in activity.recentResults" :key="result.resultId">
              <div><strong>{{ games[result.variant] || games[result.gameCode] || result.gameCode }}</strong><small>{{ date(result.playedAt) }}</small></div>
              <b :class="{ 'os-loss': result.netProfitText.startsWith('-') }">{{ number(result.netProfitText) }} 칩</b>
            </li>
          </ul>
        </div>
        <div v-if="ledger" class="os-stat os-home-block">
          <h3>최근 7일 칩 잔액</h3>
          <p v-if="!history.length">최근 7일 거래 기록이 없습니다.</p>
          <ul v-else class="os-history">
            <li v-for="point in history" :key="point.day">
              <time :datetime="point.day">{{ point.day.slice(5) }}</time>
              <span class="os-history-track" aria-hidden="true"><i :style="{ width: point.ratio + '%' }"></i></span>
              <b>{{ number(point.balance) }}</b>
            </li>
          </ul>
        </div>
        <div v-if="latestGames.length || missions" class="os-stat-grid os-home-block">
          <article v-if="latestGames.length" class="os-stat">
            <h3>최근 전적이 반영된 게임</h3>
            <ul><li v-for="row in latestGames" :key="row.gameCode">{{ games[row.gameCode] || row.gameCode }}</li></ul>
          </article>
          <article v-if="missions" class="os-stat">
            <h3>오늘의 미션</h3>
            <p>{{ completeMissions }} / {{ missions.length }} 완료</p>
          </article>
        </div>
      </template>
      <nav v-if="mode === 'HOME'" class="os-filters" aria-label="바로가기">
        <button @click="emit('navigate', 'STATS')">게임 전적</button>
        <button @click="emit('navigate', 'TRANSACTIONS')">칩 거래내역</button>
        <button @click="emit('navigate', 'MISSIONS')">일일 미션</button>
      </nav>
    </template>
    <p v-else-if="!rows.length">아직 기록이 없습니다.</p>
    <template v-else-if="mode === 'RANKING'">
      <p v-if="updated" class="os-meta">갱신 {{ updated.toLocaleTimeString('ko-KR') }}</p>
      <ol class="os-rank">
        <li v-for="(row, index) in rows" :key="row.userId" :class="{ 'os-my-rank': String(row.userId) === String(user?.userId) }">
          <span>{{ index + 1 }}</span><strong>{{ row.nickname }}</strong><small>{{ row.vipTierCode || '—' }}</small>
          <b>{{ metric === 'WIN_RATE' && row.winRate != null ? Number(row.winRate).toFixed(1) + '%' : number(row.scoreValueText ?? row.scoreValue ?? row.metricValue ?? row.score ?? row.chipBalance) }}</b>
        </li>
      </ol>
    </template>
    <template v-else-if="mode === 'STATS'">
      <div class="os-stat-grid">
        <article v-for="row in rows" :key="row.gameCode" class="os-stat">
          <h3>{{ games[row.gameCode] || row.gameCode }}</h3>
          <dl>
            <dt>전적</dt><dd>{{ number(numeric(row, 'totalPlays')) }}판 · {{ number(numeric(row, 'winCount')) }}승</dd>
            <dt>승률</dt><dd>{{ rate(numeric(row, 'totalPlays'), numeric(row, 'winCount')) }}</dd>
            <dt>누적 베팅</dt><dd>{{ number(numeric(row, 'totalWagered')) }}</dd>
            <dt>누적 지급</dt><dd>{{ number(numeric(row, 'totalPayout')) }}</dd>
            <dt>최고 당첨</dt><dd>{{ number(numeric(row, 'maxSingleWin')) }}</dd>
          </dl>
        </article>
      </div>
    </template>
    <template v-else>
      <label class="os-filter">거래 유형
        <select v-model="filter"><option value="">전체</option><option v-for="type in txTypes" :key="type">{{ type }}</option></select>
      </label>
      <ul class="os-ledger">
        <li v-for="row in filtered" :key="row.txId">
          <div><strong>{{ row.memo || row.txType }}</strong><small>{{ date(row.createdAt) }}</small></div>
          <div><b :class="{ 'os-loss': Number(numeric(row, 'amount')) < 0 }">{{ number(numeric(row, 'amount')) }}</b><small>잔액 {{ number(numeric(row, 'balanceAfter')) }}</small></div>
        </li>
      </ul>
    </template>
  </section>
</template>
