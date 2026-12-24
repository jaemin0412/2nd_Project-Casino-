import { ref, computed } from 'vue';
import { updateVipRankingBoard } from '../three/rooms/vipLounge/rankingScreen.js';

const API_BASE = '/casino';

const DEFAULT_HUD_PROFILE = () => ({
  userId: null,
  nickname: 'Guest',
  role: 'USER',
  chipBalance: 0,
  totalWagered: 0,
  totalProfit: 0,
  vipTierLevel: 0,
  vipTierCode: 'NORMAL',
  vipTierName: 'NORMAL',
  badgeColor: '',
  rank: '-',
  winRate: 0,
  totalGames: 0,
});

export function useCasinoHud(emit) {
  const isLoggedIn = ref(false);
  const hudProfile = ref(DEFAULT_HUD_PROFILE());
  const hudLoading = ref(false);
  const hudError = ref('');
  const hudNotice = ref('');
  const chipDelta = ref(0);

  const isLoginModalOpen = ref(false);
  const loginForm = ref({ email: '', password: '' });
  const loginSubmitting = ref(false);
  const loginError = ref('');

  let hasLoadedHudOnce = false;
  let deltaTimer = null;
  let noticeTimer = null;
  let vipRankTimer = null;
  let vipRankSync = null;

  const isVipUser = computed(() => {
    if (Number(hudProfile.value.vipTierLevel || 0) >= 2) return true;
    const code = String(hudProfile.value.vipTierCode || '').toUpperCase();
    return code !== '' && code !== 'NORMAL' && code !== 'BRONZE' && code !== 'NONE';
  });

  const hudBorderStyle = computed(() => {
    const color = hudProfile.value.badgeColor;
    return color ? { borderLeftColor: color } : {};
  });

  const vipBadgeStyle = computed(() => {
    const color = hudProfile.value.badgeColor;
    if (!color) return {};
    return {
      borderColor: color,
      color: '#fff6dc',
      backgroundColor: 'rgba(255, 255, 255, 0.08)',
    };
  });

  const showChipDelta = (diff) => {
    if (!diff) return;
    chipDelta.value = diff;
    clearTimeout(deltaTimer);
    deltaTimer = setTimeout(() => {
      chipDelta.value = 0;
    }, 2500);
  };

  const showHudNotice = (msg) => {
    hudNotice.value = msg;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      hudNotice.value = '';
    }, 3000);
  };

  const apiRequest = async (url, options = {}) => {
    const fullUrl = url.startsWith(API_BASE) ? url : `${API_BASE}${url}`;
    const res = await fetch(fullUrl, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });

    if (res.status === 401 || res.status === 403) {
      const err = new Error('UNAUTHORIZED');
      err.status = res.status;
      throw err;
    }

    let json = null;
    try {
      json = await res.json();
    } catch {
      throw new Error(`서버 응답 파싱 실패 (HTTP ${res.status})`);
    }

    if (!res.ok || json.success === false) {
      throw new Error(json.message || `API 요청 실패 (HTTP ${res.status})`);
    }
    return json;
  };

  const extractStatsFromRankApi = (statsData) => {
    if (!statsData) return null;

    const sumRows = (rows) => {
      if (!Array.isArray(rows) || rows.length === 0) return null;
      let totalGames = 0;
      let totalWins = 0;
      for (const row of rows) {
        const wins = Number(row.winCount ?? row.wins ?? 0);
        const losses = Number(row.loseCount ?? row.lossCount ?? row.losses ?? 0);
        const games = Number(
          row.totalPlays ?? row.totalGames ?? row.gamesPlayed ?? row.playCount ?? row.roundCount ?? row.betCount ?? wins + losses
        );
        totalGames += games;
        totalWins += wins;
      }
      const winRate = totalGames > 0 ? Math.round((totalWins / totalGames) * 1000) / 10 : 0;
      return { totalGames, winRate };
    };

    if (Array.isArray(statsData)) return sumRows(statsData);

    const summary = statsData.summary ?? statsData.total ?? statsData;
    const wins = Number(summary.winCount ?? summary.wins ?? 0);
    const losses = Number(summary.loseCount ?? summary.lossCount ?? summary.losses ?? 0);
    const rawGames =
      summary.totalPlays ?? summary.totalGames ?? summary.gamesPlayed ?? summary.playCount ?? summary.roundCount ?? summary.betCount;

    if (rawGames !== undefined && rawGames !== null) {
      const totalGames = Number(rawGames);
      const winRate =
        summary.winRate !== undefined && summary.winRate !== null
          ? Math.round(Number(summary.winRate) * 10) / 10
          : totalGames > 0
            ? Math.round((wins / totalGames) * 1000) / 10
            : 0;
      return { totalGames, winRate };
    }

    const nestedList = statsData.stats ?? statsData.gameStats ?? statsData.list ?? statsData.items;
    if (Array.isArray(nestedList)) return sumRows(nestedList);

    if (wins + losses > 0) {
      const totalGames = wins + losses;
      return { totalGames, winRate: Math.round((wins / totalGames) * 1000) / 10 };
    }
    return null;
  };

  const summarizeBets = (bets) => {
    if (!Array.isArray(bets) || bets.length === 0) return { totalGames: 0, winRate: 0 };
    const totalGames = bets.length;
    const wins = bets.filter((bet) => {
      const status = String(bet.status || '').toUpperCase();
      return status === 'WIN' || status === 'WON' || status === 'JACKPOT';
    }).length;
    return { totalGames, winRate: Math.round((wins / totalGames) * 1000) / 10 };
  };

  const extractMyRank = (liveData, userId) => {
    const list = Array.isArray(liveData)
      ? liveData
      : liveData?.rankings ?? liveData?.list ?? liveData?.items ?? liveData?.content ?? [];
    if (!Array.isArray(list) || list.length === 0) return '-';
    const idx = list.findIndex((row) => Number(row.userId) === Number(userId));
    if (idx === -1) return '-';
    const row = list[idx];
    return row.rank ?? row.ranking ?? row.rankNo ?? row.rankOrder ?? idx + 1;
  };

  const startVipRankingSync = (roomGroup) => {
    stopVipRankingSync();
    const sync = { controller: new AbortController(), rows: [], updatedAt: null, busy: false };
    vipRankSync = sync;
    const { signal } = sync.controller;

    async function refresh() {
      if (signal.aborted || sync.busy) return;
      sync.busy = true;
      try {
        const res = await apiRequest('/api/ranks/live?metricType=BALANCE&limit=5', { signal, cache: 'no-store' });
        if (signal.aborted) return;
        const raw = res?.data;
        const list = Array.isArray(raw)
          ? raw
          : raw?.rankings ?? raw?.list ?? raw?.items ?? raw?.content;
        if (!Array.isArray(list)) throw new Error('Invalid live ranking response');
        sync.rows = list.slice(0, 5).map((row, idx) => ({
          rank: row.rankNo ?? row.rank ?? row.ranking ?? idx + 1,
          nickname: row.nickname || row.userName || `VIP #${idx + 1}`,
          tier: row.vipTierName || row.vipTierCode || 'VIP',
          chips: row.scoreValue ?? row.chipBalance ?? row.metricValue ?? row.score ?? null,
          winRate: row.winRate ?? null,
        }));
        sync.updatedAt = new Date();
        updateVipRankingBoard(roomGroup, sync.rows, sync.updatedAt);
      } catch (err) {
        if (signal.aborted) return;
        updateVipRankingBoard(roomGroup, sync.rows, sync.updatedAt, 'error');
        console.warn('[VIP 랭킹 보드 연동 오류]', err);
      } finally {
        sync.busy = false;
      }
    }

    void refresh();
    vipRankTimer = setInterval(refresh, 30000);
  };

  const stopVipRankingSync = () => {
    vipRankSync?.controller.abort();
    vipRankSync = null;
    clearInterval(vipRankTimer);
    vipRankTimer = null;
  };

  const refreshHud = async () => {
    hudLoading.value = true;
    hudError.value = '';
    try {
      const meRes = await apiRequest('/api/auth/me', { method: 'GET' });
      const me = meRes.data || {};
      const userId = me.userId;
      if (!userId) throw new Error('UNAUTHORIZED');
      isLoggedIn.value = true;

      const [balanceResult, statsResult, liveRankResult, betsResult] = await Promise.allSettled([
        apiRequest(`/api/chips/balance/${userId}`, { method: 'GET' }),
        apiRequest(`/api/ranks/stats/${userId}`, { method: 'GET' }),
        apiRequest('/api/ranks/live?limit=100', { method: 'GET' }),
        apiRequest(`/api/games/bets/user/${userId}`, { method: 'GET' }),
      ]);

      const balanceDto =
        balanceResult.status === 'fulfilled' && balanceResult.value?.data ? balanceResult.value.data : me;
      const merged = { ...me, ...balanceDto };

      const statsData = statsResult.status === 'fulfilled' ? statsResult.value?.data : null;
      const liveRankData = liveRankResult.status === 'fulfilled' ? liveRankResult.value?.data : null;
      const betsList =
        betsResult.status === 'fulfilled' && Array.isArray(betsResult.value?.data) ? betsResult.value.data : [];

      const parsedStats = extractStatsFromRankApi(statsData);
      const fallbackBetStats = summarizeBets(betsList);

      const totalGames = parsedStats?.totalGames > 0 ? parsedStats.totalGames : fallbackBetStats.totalGames;
      const winRate = parsedStats?.totalGames > 0 ? parsedStats.winRate : fallbackBetStats.winRate;
      const rank = extractMyRank(liveRankData, userId);

      const prevChips = hudProfile.value.chipBalance;
      const nextChips = Number(merged.chipBalance ?? 0);

      hudProfile.value = {
        userId,
        nickname: merged.nickname || merged.email || `User #${userId}`,
        role: merged.role || 'USER',
        chipBalance: nextChips,
        totalWagered: Number(merged.totalWagered ?? 0),
        totalProfit: Number(merged.totalProfit ?? 0),
        vipTierLevel: Number(merged.vipTierLevel ?? 0),
        vipTierCode: merged.vipTierCode || 'NORMAL',
        vipTierName: merged.vipTierName || merged.vipTierCode || 'NORMAL',
        badgeColor: merged.badgeColor || '',
        rank,
        winRate,
        totalGames,
      };

      if (hasLoadedHudOnce && nextChips !== prevChips) {
        showChipDelta(nextChips - prevChips);
      }
      hasLoadedHudOnce = true;
      emit('hud-updated', { ...hudProfile.value });
    } catch (err) {
      if (err.message === 'UNAUTHORIZED') {
        isLoggedIn.value = false;
        hasLoadedHudOnce = false;
        hudProfile.value = DEFAULT_HUD_PROFILE();
        hudError.value = 'ESC로 마우스를 풀고 로그인해 주세요';
      } else {
        hudError.value = '백엔드 서버 연결 확인 필요';
      }
      console.warn('[HUD API 오류]', err);
    } finally {
      hudLoading.value = false;
    }
  };

  const onExternalHudSync = (event) => {
    const detail = event?.detail || {};
    const immediateBalance = detail.chipBalance ?? detail.balance ?? detail.afterBalance;
    if (immediateBalance !== undefined && immediateBalance !== null && hasLoadedHudOnce) {
      const prev = hudProfile.value.chipBalance;
      const next = Number(immediateBalance);
      if (!Number.isNaN(next) && next !== prev) {
        hudProfile.value.chipBalance = next;
        showChipDelta(next - prev);
        emit('hud-updated', { ...hudProfile.value });
      }
    }
    refreshHud();
  };

  const handleLogin = async () => {
    loginSubmitting.value = true;
    loginError.value = '';
    try {
      await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: loginForm.value.email,
          password: loginForm.value.password,
        }),
      });
      loginForm.value.password = '';
      isLoginModalOpen.value = false;
      await refreshHud();
      showHudNotice('로그인 완료');
    } catch (err) {
      loginError.value =
        err.message === 'UNAUTHORIZED' ? '이메일 또는 비밀번호를 확인해 주세요.' : err.message;
    } finally {
      loginSubmitting.value = false;
    }
  };

  const handleDailyBonus = async () => {
    hudLoading.value = true;
    hudError.value = '';
    try {
      const res = await apiRequest('/api/chips/daily-bonus', {
        method: 'POST',
        body: JSON.stringify({ userId: hudProfile.value.userId }),
      });
      showHudNotice(res.message || '일일 보너스 지급 완료');
      await refreshHud();
    } catch (err) {
      hudError.value = err.message || '보너스 수령 실패';
    } finally {
      hudLoading.value = false;
    }
  };

  const cleanupHudTimers = () => {
    clearTimeout(deltaTimer);
    clearTimeout(noticeTimer);
    stopVipRankingSync();
  };

  return {
    isLoggedIn,
    hudProfile,
    hudLoading,
    hudError,
    hudNotice,
    chipDelta,
    isLoginModalOpen,
    loginForm,
    loginSubmitting,
    loginError,
    isVipUser,
    hudBorderStyle,
    vipBadgeStyle,
    showHudNotice,
    refreshHud,
    onExternalHudSync,
    handleLogin,
    handleDailyBonus,
    startVipRankingSync,
    stopVipRankingSync,
    cleanupHudTimers,
  };
}
