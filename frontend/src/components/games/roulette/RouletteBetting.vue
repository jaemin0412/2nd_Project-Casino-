<template>
<div  class="roulette-mat-wrap">
        <div class="roulette-mat" @contextmenu.prevent="resetBet">
          <!-- 0번 (좌측 3행 세로) -->
          <button
            type="button"
            class="mat-cell zero"
            :class="{
              selected: selectedOption === 'NUM_0',
              winning: winningRouletteNumber === 0,
            }"
            @click="placeRouletteChip('NUM_0')"
          >
            <span class="cell-num">0</span>
            <span v-if="winningRouletteNumber === 0" class="win-marker">★</span>
            <span
              v-if="selectedOption === 'NUM_0'"
              class="placed-chip"
              :class="{ stacked: betAmount > activeChip }"
              :style="getPlacedChipStyle(betAmount)"
            >
              {{ formatChipText(betAmount) }}
            </span>
          </button>

          <!-- 1~36번 (3×12 정통 배열) -->
          <button
            v-for="num in ROULETTE_GRID_NUMBERS"
            :key="num"
            type="button"
            class="mat-cell number"
            :class="{
              red: RED_NUMBERS.has(num),
              black: !RED_NUMBERS.has(num),
              selected: selectedOption === `NUM_${num}`,
              winning: winningRouletteNumber === num,
            }"
            @click="placeRouletteChip(`NUM_${num}`)"
          >
            <span class="cell-num">{{ num }}</span>
            <span v-if="winningRouletteNumber === num" class="win-marker">★</span>
            <span
              v-if="selectedOption === `NUM_${num}`"
              class="placed-chip"
              :class="{ stacked: betAmount > activeChip }"
              :style="getPlacedChipStyle(betAmount)"
            >
              {{ formatChipText(betAmount) }}
            </span>
          </button>

          <!-- 1st / 2nd / 3rd 12 -->
          <button
            v-for="dozen in DOZEN_BETS"
            :key="dozen.opt"
            type="button"
            class="mat-cell outside dozen"
            :class="{ selected: selectedOption === dozen.opt }"
            :style="{ gridColumn: dozen.col, gridRow: 4 }"
            @click="placeRouletteChip(dozen.opt)"
          >
            <span>{{ dozen.label }} <small>({{ dozen.sub }})</small></span>
            <span
              v-if="selectedOption === dozen.opt"
              class="placed-chip"
              :class="{ stacked: betAmount > activeChip }"
              :style="getPlacedChipStyle(betAmount)"
            >
              {{ formatChipText(betAmount) }}
            </span>
          </button>

          <!-- 1-18 / EVEN / RED / BLACK / ODD / 19-36 -->
          <button
            v-for="out in OUTSIDE_BETS"
            :key="out.opt"
            type="button"
            class="mat-cell outside"
            :class="[out.tone, { selected: selectedOption === out.opt }]"
            :style="{ gridColumn: out.col, gridRow: 5 }"
            @click="placeRouletteChip(out.opt)"
          >
            <span>{{ out.label }}</span>
            <span
              v-if="selectedOption === out.opt"
              class="placed-chip"
              :class="{ stacked: betAmount > activeChip }"
              :style="getPlacedChipStyle(betAmount)"
            >
              {{ formatChipText(betAmount) }}
            </span>
          </button>
        </div>
      </div>
</template>
<script setup>
// The session owns these refs; destructuring keeps the same live refs.
const props = defineProps({ state: Object });
const {
  betAmount,
  activeChip,
  selectedOption,
  RED_NUMBERS,
  ROULETTE_GRID_NUMBERS,
  DOZEN_BETS,
  OUTSIDE_BETS,
  winningRouletteNumber,
  formatChipText,
  getPlacedChipStyle,
  placeRouletteChip,
  resetBet,
} = props.state;
</script>
<style scoped src="../common/tableHud.css"></style>
