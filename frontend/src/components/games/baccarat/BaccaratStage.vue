<template>

  <div class="game-stage-overlay" :class="`theme-${gameCode.toLowerCase()}`">
    <div class="stage-content" :class="{ 'is-roulette': gameCode === 'ROULETTE' }">
      <!-- 1. 룰렛 상단 회전 휠 무대 -->
      

      <!-- 2. 슬롯머신 풀스크린 무대 -->
      

      <!-- 3. 바카라 풀스크린 무대 -->
      <div  class="baccarat-stage">
        <div
          class="baccarat-side player"
          :class="{ winner: !playing && lastResult?.parsed?.winner === 'PLAYER' }"
        >
          <span class="side-title">PLAYER</span>
          <div class="score-circle">
            {{ playing ? '·' : (lastResult?.parsed?.playerScore ?? '-') }}
          </div>
          <div v-if="playerCards.length" class="card-row">
            <div
              v-for="(c, i) in playerCards"
              :key="'p' + i"
              class="playing-card"
              :class="{ red: c.red }"
            >
              <span class="card-rank">{{ c.rank }}</span>
              <span class="card-suit">{{ c.suit }}</span>
            </div>
          </div>
        </div>

        <div class="baccarat-vs">
          <span>{{ playing ? 'DEALING' : (lastResult?.parsed?.winner || 'VS') }}</span>
        </div>

        <div
          class="baccarat-side banker"
          :class="{ winner: !playing && lastResult?.parsed?.winner === 'BANKER' }"
        >
          <span class="side-title">BANKER</span>
          <div class="score-circle">
            {{ playing ? '·' : (lastResult?.parsed?.bankerScore ?? '-') }}
          </div>
          <div v-if="bankerCards.length" class="card-row">
            <div
              v-for="(c, i) in bankerCards"
              :key="'b' + i"
              class="playing-card"
              :class="{ red: c.red }"
            >
              <span class="card-rank">{{ c.rank }}</span>
              <span class="card-suit">{{ c.suit }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

</template>
<script setup>
const props = defineProps({ gameCode: String, playing: Boolean, lastResult: Object, recentRounds: Array, stageState: Object });
const { playerCards, bankerCards } = props.stageState;
</script>
<style scoped src="../common/stage.css"></style>
