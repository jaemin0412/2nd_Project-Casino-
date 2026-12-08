<template>
<div  class="table-felt poker-felt">
      <div class="zone-block compact">
        <div class="zone-header">
          <span class="zone-title">DEALER HAND</span>
          <span v-if="pkRevealDealer && pkDealerEval" class="hand-rank-badge dealer">
            {{ pkDealerEval.name }}
          </span>
        </div>
        <div class="card-hand">
          <div
            v-for="(card, idx) in pkDealerHand"
            :key="'pkd-' + idx"
            class="playing-card"
            :class="{ red: card.red, hidden: !pkRevealDealer }"
          >
            <template v-if="!pkRevealDealer">
              <span class="card-back-logo">A</span>
            </template>
            <template v-else>
              <span class="card-rank">{{ card.label }}</span>
              <span class="card-suit">{{ card.suit }}</span>
            </template>
          </div>
          <div v-if="!pkDealerHand.length" class="card-placeholder">DEALER</div>
        </div>
      </div>

      <!-- 커뮤니티 카드 5장 -->
      <div class="community-block">
        <span class="community-label">COMMUNITY CARDS · POT {{ pkPot.toLocaleString() }} CHIPS</span>
        <div class="card-hand">
          <div
            v-for="slot in 5"
            :key="'comm-' + slot"
            class="playing-card"
            :class="pkCommunity[slot - 1] ? { red: pkCommunity[slot - 1].red } : 'empty-slot'"
          >
            <template v-if="pkCommunity[slot - 1]">
              <span class="card-rank">{{ pkCommunity[slot - 1].label }}</span>
              <span class="card-suit">{{ pkCommunity[slot - 1].suit }}</span>
            </template>
            <template v-else>
              <span class="slot-index">{{ slot <= 3 ? 'FLOP' : slot === 4 ? 'TURN' : 'RIVER' }}</span>
            </template>
          </div>
        </div>
        <div v-if="resultBanner" class="result-strip" :class="resultBanner.tone">
          <strong>{{ resultBanner.title }}</strong>
          <span>{{ resultBanner.sub }}</span>
        </div>
      </div>

      <div class="zone-block compact">
        <div class="zone-header">
          <span class="zone-title">YOUR HAND</span>
          <span v-if="pkPlayerEval" class="hand-rank-badge player">
            {{ pkPlayerEval.name }}
          </span>
        </div>
        <div class="card-hand">
          <div
            v-for="(card, idx) in pkPlayerHand"
            :key="'pkp-' + idx"
            class="playing-card"
            :class="{ red: card.red }"
          >
            <span class="card-rank">{{ card.label }}</span>
            <span class="card-suit">{{ card.suit }}</span>
          </div>
          <div v-if="!pkPlayerHand.length" class="card-placeholder">PLAYER</div>
        </div>
      </div>
    </div>
</template>
<script setup>
// The session owns these refs; destructuring keeps the same live refs.
const props = defineProps({ state: Object });
const {
  resultBanner,
  pkPlayerHand,
  pkDealerHand,
  pkCommunity,
  pkRevealDealer,
  pkPot,
  pkPlayerEval,
  pkDealerEval,
} = props.state;
</script>
<style scoped src="../common/cardTable.css"></style>
