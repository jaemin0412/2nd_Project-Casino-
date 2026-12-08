import { computed, ref, watch, onUnmounted } from 'vue';
import { parseCard } from '../../../games/common/cards.js';
export function useBaccaratStage(props) {
const playerCards = computed(() =>
  (props.lastResult?.parsed?.playerCards || []).map(parseCard)
);

const bankerCards = computed(() =>
  (props.lastResult?.parsed?.bankerCards || []).map(parseCard)
);
return { playerCards, bankerCards };
}
