import {computed} from 'vue';
export function useRouletteBetting({props,betAmount,activeChip,selectedOption,sound}) {
const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

const ROULETTE_GRID_NUMBERS = [
  3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36,
  2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35,
  1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34,
];

const DOZEN_BETS = [
  { opt: 'DOZEN_1', label: '1st 12', sub: '3x', col: '2 / span 4' },
  { opt: 'DOZEN_2', label: '2nd 12', sub: '3x', col: '6 / span 4' },
  { opt: 'DOZEN_3', label: '3rd 12', sub: '3x', col: '10 / span 4' },
];

const OUTSIDE_BETS = [
  { opt: 'LOW', label: '1 - 18', col: '2 / span 2', tone: 'neutral' },
  { opt: 'EVEN', label: 'EVEN', col: '4 / span 2', tone: 'neutral' },
  { opt: 'RED', label: 'RED', col: '6 / span 2', tone: 'red' },
  { opt: 'BLACK', label: 'BLACK', col: '8 / span 2', tone: 'black' },
  { opt: 'ODD', label: 'ODD', col: '10 / span 2', tone: 'neutral' },
  { opt: 'HIGH', label: '19 - 36', col: '12 / span 2', tone: 'neutral' },
];

const winningRouletteNumber = computed(() => {
  if (props.gameCode !== 'ROULETTE' || props.playing) return null;
  const num = props.lastResult?.parsed?.winningNumber;
  return num !== undefined && num !== null ? Number(num) : null;
});

function placeRouletteChip(opt, amount = activeChip.value) {
  if (props.playing) return;

  activeChip.value = amount;
  sound.chipClick();

  if (selectedOption.value === opt) {
    betAmount.value = Math.min(100000, Number(betAmount.value) + amount);
  } else {
    selectedOption.value = opt;
    betAmount.value = amount;
  }
}
return {RED_NUMBERS,ROULETTE_GRID_NUMBERS,DOZEN_BETS,OUTSIDE_BETS,winningRouletteNumber,placeRouletteChip};
}