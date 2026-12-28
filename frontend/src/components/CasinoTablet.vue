<script setup>
import { nextTick, ref, watch } from 'vue';
import { formatTabletNumber } from './tablet/formatTabletNumber.js';
import './tablet/tabletFrame.css';
import './tablet/tabletV3.css';

const props = defineProps({
  visible: Boolean, activeTab: { type: String, default: 'HOME' }, chips: [Number, String],
  nickname: String, vipTierName: String, bonusClaimed: Boolean, bonusBusy: Boolean,
});
defineEmits(['close', 'change-tab', 'claim-bonus']);

const tabs = [
  ['HOME', '홈'], ['PROFILE', '내 프로필'], ['RANKING', '명예의 전당'], ['STATS', '게임 전적'],
  ['EXCHANGE', '칩 환전소'], ['TRANSACTIONS', '칩 거래내역'], ['MISSIONS', '일일 미션'],
  ['INVENTORY', '인벤토리'], ['SHOP', 'VIP 부티크'], ['SETTINGS', '환경설정'],
];

const content = ref(null);
const closeButton = ref(null);
watch(() => props.activeTab, async () => {
  await nextTick();
  if (content.value) content.value.scrollTop = 0;
});
watch(() => props.visible, async visible => {
  if (!visible) return;
  await nextTick();
  closeButton.value?.focus({ preventScroll: true });
});
</script>

<template>
  <Transition name="tablet-pop">
    <div v-if="visible" class="tablet-backdrop" @click.self="$emit('close')" @keydown.esc.stop.prevent="$emit('close')">
      <section class="tablet-frame" role="dialog" aria-modal="true" aria-label="CASH-NO OS">
        <header class="tablet-statusbar">
          <div class="status-left"><strong>CASH-NO OS</strong><span class="os-ver">V3.0</span></div>
          <div class="status-right">
            <span v-if="vipTierName" class="tier-pill">{{ vipTierName }}</span>
            <span class="user-pill">{{ nickname }}</span>
            <span class="chip-pill"><b>{{ formatTabletNumber(chips) }}</b> CHIPS</span>
            <button ref="closeButton" class="close-btn" type="button" aria-label="닫기" @click="$emit('close')">×</button>
          </div>
        </header>
        <div class="tablet-body">
          <nav class="tablet-sidebar" aria-label="개인 관리 메뉴">
            <button v-for="[id, label] in tabs" :key="id" class="nav-app" :class="{ active: activeTab === id }"
              :aria-current="activeTab === id ? 'page' : undefined" @click="$emit('change-tab', id)">{{ label }}</button>
            <button class="bonus-app" :disabled="bonusClaimed || bonusBusy" @click="$emit('claim-bonus')">
              {{ bonusClaimed ? '오늘 보너스 수령 완료' : bonusBusy ? '확인 중…' : '일일 보너스' }}
            </button>
          </nav>
          <main ref="content" class="tablet-content">
            <Transition name="os-view">
              <div :key="activeTab"><slot :name="activeTab.toLowerCase()" /></div>
            </Transition>
          </main>
        </div>
      </section>
    </div>
  </Transition>
</template>
