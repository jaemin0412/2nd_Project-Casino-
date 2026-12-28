<script setup>
import { computed, ref, watch } from 'vue';
import { formatTabletNumber as number } from './formatTabletNumber.js';

const props = defineProps({ collection: Object, mode: String });
const selectedCode = ref('');
const inventory = computed(() => props.mode === 'INVENTORY');
const skins = computed(() => props.collection?.skins);
const keys = computed(() => props.collection?.keys);
const items = computed(() => (skins.value?.items.value ?? []).filter(item => !inventory.value || item.inventoryId));
const selected = computed(() => items.value.find(item => item.itemCode === selectedCode.value));
watch(() => [props.collection, props.mode], () => {
  selectedCode.value = '';
  void skins.value?.refresh();
  if (inventory.value) void keys.value?.refresh();
}, { immediate: true });
</script>

<template>
  <section class="os-page">
    <h2>{{ inventory ? '인벤토리' : 'VIP 부티크' }}</h2>
    <template v-if="inventory && keys">
      <h3>비밀방 열쇠</h3>
      <p v-if="keys.error.value" role="alert">{{ keys.error.value }} <button @click="keys.refresh">다시 시도</button></p>
      <p v-else-if="!keys.state.value" role="status">열쇠 정보를 불러오는 중…</p>
      <template v-else>
        <p>{{ keys.state.value.ownedKeys?.length ? keys.state.value.ownedKeys.join(' · ').replaceAll('KEY_', '') : '보유한 열쇠가 없습니다.' }}</p>
        <p v-if="keys.state.value.nextKey">열쇠 조각 {{ keys.state.value.fragments }} / 7
          <button :disabled="keys.busy.value || keys.state.value.fragments < 7" @click="keys.craft">열쇠 조합</button>
        </p>
      </template>
    </template>
    <h3>{{ inventory ? '보유 스킨' : '판매 중인 스킨' }}</h3>
    <p v-if="!skins || skins.busy.value" role="status">스킨 정보를 불러오는 중…</p>
    <p v-if="skins?.error.value" role="alert">{{ skins.error.value }} <button :disabled="skins.busy.value" @click="skins.refresh">다시 시도</button></p>
    <p v-else-if="skins && !skins.busy.value && !items.length">{{ inventory ? '보유한 스킨이 없습니다.' : '판매 중인 스킨이 없습니다.' }}</p>
    <div class="os-stat-grid">
      <button v-for="item in items" :key="item.itemCode" class="os-product" :aria-pressed="selectedCode === item.itemCode" @click="selectedCode = item.itemCode">
        <strong>{{ item.itemName }}</strong><small>{{ item.equipped ? '장착 중' : item.inventoryId ? '보유 중' : number(item.priceChips) + ' 칩' }}</small>
      </button>
    </div>
    <article v-if="selected" class="os-stat os-product-detail">
      <h3>{{ selected.itemName }}</h3>
      <p v-if="!selected.inventoryId">가격 {{ number(selected.priceChips) }} 칩</p>
      <p>보유 칩 {{ number(skins.balance.value) }}</p>
      <button v-if="!selected.inventoryId" :disabled="skins.busy.value || skins.balance.value == null || skins.balance.value < selected.priceChips" @click="skins.purchase(selected.itemCode)">구매</button>
      <button v-else-if="selected.equipped" :disabled="skins.busy.value" @click="skins.unequip">기본 외형으로 돌아가기</button>
      <button v-else :disabled="skins.busy.value" @click="skins.equip(selected.itemCode)">장착</button>
    </article>
  </section>
</template>
