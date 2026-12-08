import { computed } from 'vue';

export function useBaccaratRoadmap(props) {
  const baccaratRoadmap = computed(() => {
    if (props.gameCode !== 'BACCARAT') return [];
    const seen = new Set();
    const rows = [];
    for (const round of props.recentRounds || []) {
      try {
        const raw = round.resultData;
        const result = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!['PLAYER', 'BANKER', 'TIE'].includes(result?.winner)) continue;
        if (round.roundId != null) {
          if (seen.has(round.roundId)) continue;
          seen.add(round.roundId);
        }
        rows.push({ ...result, roundId: round.roundId, roundNo: round.roundNo });
      } catch {
        // An invalid row must not prevent the other results from rendering.
      }
    }
    // The existing API returns newest rounds first (round_no DESC).
    // Preserve that API contract and display chronologically, top to bottom per column.
    return rows.slice(0, 48).reverse();
  });
  return { baccaratRoadmap };
}
