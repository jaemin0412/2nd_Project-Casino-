<template>
<div  class="table-felt">
      <div class="zone-block">
        <div class="zone-header">
          <span class="zone-title">DEALER</span>
          <span class="score-badge">{{ bjDealerDisplayScore }}</span>
        </div>
        <div class="card-hand">
          <div
            v-for="(card, idx) in bjDealerHand"
            :key="'d-' + idx"
            class="playing-card"
            :class="{ red: card.red, hidden: idx === 1 && !bjRevealDealer }"
          >
            <template v-if="idx === 1 && !bjRevealDealer">
              <span class="card-back-logo">A</span>
            </template>
            <template v-else>
              <span class="card-rank">{{ card.label }}</span>
              <span class="card-suit">{{ card.suit }}</span>
            </template>
          </div>
          <div v-if="!bjDealerHand.length" class="card-placeholder">DEALER</div>
        </div>
      </div>

      <div v-if="resultBanner" class="result-strip" :class="resultBanner.tone">
        <strong>{{ resultBanner.title }}</strong>
        <span>{{ resultBanner.sub }}</span>
      </div>
      <div v-else class="felt-watermark">
        <span>BLACKJACK PAYS 3 TO 2 · DEALER STANDS ON 17</span>
      </div>

      <div class="zone-block">
        <div class="zone-header">
          <span class="zone-title">PLAYER</span>
          <span class="score-badge player">{{ bjPlayerScore || '-' }}</span>
          <span v-if="bjDoubled" class="double-tag">DOUBLE ×2</span>
        </div>
        <div class="card-hand">
          <div
            v-for="(card, idx) in bjPlayerHand"
            :key="'p-' + idx"
            class="playing-card"
            :class="{ red: card.red }"
          >
            <span class="card-rank">{{ card.label }}</span>
            <span class="card-suit">{{ card.suit }}</span>
          </div>
          <div v-if="!bjPlayerHand.length" class="card-placeholder">PLAYER</div>
        </div>
      </div>
    </div>
</template>
<script setup>
// The session owns these refs; destructuring keeps the same live refs.
const props = defineProps({ state: Object });
const {
  resultBanner,
  bjPlayerHand,
  bjDealerHand,
  bjRevealDealer,
  bjDoubled,
  bjPlayerScore,
  bjDealerDisplayScore,
} = props.state;
</script>
<style scoped src="../common/cardTable.css"></style>
