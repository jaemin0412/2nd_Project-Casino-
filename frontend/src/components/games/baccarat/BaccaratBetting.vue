<template>
<div  class="baccarat-felt">
        <button
          class="felt-btn player"
          :class="{ active: selectedOption === 'PLAYER' }"
          @click="selectOption('PLAYER')"
        >
          <strong>PLAYER</strong>
          <span>2.0x</span>
        </button>
        <button
          class="felt-btn tie"
          :class="{ active: selectedOption === 'TIE' }"
          @click="selectOption('TIE')"
        >
          <strong>TIE</strong>
          <span>9.0x</span>
        </button>
        <button
          class="felt-btn banker"
          :class="{ active: selectedOption === 'BANKER' }"
          @click="selectOption('BANKER')"
        >
          <strong>BANKER</strong>
          <span>1.95x</span>
        </button>
      </div>
</template>
<script setup>
// The session owns these refs; destructuring keeps the same live refs.
const props = defineProps({ state: Object });
const {
  selectedOption,
  selectOption,
} = props.state;
</script>
<style scoped src="../common/tableHud.css"></style>
