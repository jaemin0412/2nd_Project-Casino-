import {computed} from 'vue';
export function useBaccaratRoadmap(props) {
function parseRoundData(round) {
  try {
    return typeof round.resultData === 'string'
      ? JSON.parse(round.resultData)
      : round.resultData;
  } catch {
    return null;
  }
}

const baccaratRoadmap = computed(() => {
  if (props.gameCode !== 'BACCARAT') return [];
  return props.recentRounds
    .map(parseRoundData)
    .filter((r) => r && r.winner)
    .slice(0, 12)
    .reverse();
});
return {baccaratRoadmap};
}