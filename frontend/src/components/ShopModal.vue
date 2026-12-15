<script setup>
import { ref, computed, onMounted } from 'vue';
import api from '../api';
import { useAuthStore } from '../stores/auth';
import { sound } from '../utils/sound';

const emit = defineEmits(['close', 'toast']);
const auth = useAuthStore();

const tab = ref('shop'); // 'shop' | 'inventory'
const selectedSlot = ref('ALL');
const items = ref([]);
const inventory = ref([]);
const loading = ref(false);

const SLOTS = [
  { code: 'ALL', label: '전체' },
  { code: 'HAND_SKIN', label: '장갑' },
  { code: 'WATCH', label: '시계' },
  { code: 'RING', label: '반지' },
  { code: 'CHIP_SKIN', label: '칩 스킨' },
  { code: 'TITLE', label: '칭호' },
];

const ownedCodes = computed(() => new Set(inventory.value.map((i) => i.itemCode)));

const filteredItems = computed(() => {
  if (selectedSlot.value === 'ALL') return items.value;
  return items.value.filter((i) => i.slotType === selectedSlot.value);
});

const filteredInventory = computed(() => {
  if (selectedSlot.value === 'ALL') return inventory.value;
  return inventory.value.filter((i) => i.slotType === selectedSlot.value);
});

async function loadData() {
  loading.value = true;
  try {
    const [shopRes, invRes] = await Promise.all([
      api.get('/items'),
      api.get(`/items/inventory/${auth.user.userId}`),
    ]);
    items.value = shopRes.data.data || [];
    inventory.value = invRes.data.data || [];
  } catch (err) {
    emit('toast', err.response?.data?.message || '상점 정보를 불러오지 못했습니다.');
  } finally {
    loading.value = false;
  }
}

async function handlePurchase(item) {
  try {
    const res = await api.post('/items/purchase', { itemCode: item.itemCode });
    sound.win();
    emit('toast', res.data.message || `${item.itemName} 구매 완료!`);
    await Promise.all([auth.fetchMe(), loadData()]);
  } catch (err) {
    sound.lose();
    emit('toast', err.response?.data?.message || '구매에 실패했습니다.');
  }
}

async function handleToggleEquip(invItem) {
  try {
    const endpoint = invItem.isEquipped ? '/items/unequip' : '/items/equip';
    const res = await api.post(endpoint, { inventoryId: invItem.inventoryId });
    sound.chipClick();
    emit('toast', res.data.message || (invItem.isEquipped ? '장착 해제됨' : '장착 완료!'));
    await Promise.all([loadData(), auth.fetchEquippedItems()]);
  } catch (err) {
    emit('toast', err.response?.data?.message || '장착 변경에 실패했습니다.');
  }
}

onMounted(loadData);
</script>

<template>
  <div class="modal-backdrop" @click.self="$emit('close')">
    <div class="shop-card">
      <div class="modal-header">
        <div>
          <h3>💎 CASH-NO VIP BOUTIQUE</h3>
          <span class="sub-info">
            보유 칩: <strong>{{ (auth.user?.chipBalance ?? 0).toLocaleString() }}</strong> |
            VIP Lv.{{ auth.user?.vipTierLevel ?? 1 }}
          </span>
        </div>
        <button class="close-btn" @click="$emit('close')">✕</button>
      </div>

      <div class="top-tabs">
        <button :class="{ active: tab === 'shop' }" @click="tab = 'shop'">아이템 상점</button>
        <button :class="{ active: tab === 'inventory' }" @click="tab = 'inventory'">
          내 인벤토리 ({{ inventory.length }})
        </button>
      </div>

      <div class="slot-filters">
        <button
          v-for="s in SLOTS"
          :key="s.code"
          :class="{ active: selectedSlot === s.code }"
          @click="selectedSlot = s.code"
        >
          {{ s.label }}
        </button>
      </div>

      <div v-if="loading" class="empty-state">불러오는 중...</div>

      <!-- 상점 탭 -->
      <div v-else-if="tab === 'shop'" class="item-grid">
        <div v-for="item in filteredItems" :key="item.itemCode" class="item-box">
          <div class="item-top">
            <span class="slot-tag">{{ item.slotType }}</span>
            <span class="vip-req">VIP Lv.{{ item.requiredVipLevel ?? 1 }}+</span>
          </div>
          <div class="item-name">{{ item.itemName }}</div>
          <div class="item-desc">{{ item.description || item.itemCode }}</div>
          <div class="item-footer">
            <span class="price">{{ (item.price ?? 0).toLocaleString() }} 칩</span>
            <button
              v-if="ownedCodes.has(item.itemCode)"
              class="action-btn owned"
              disabled
            >
              보유 중
            </button>
            <button v-else class="action-btn gold" @click="handlePurchase(item)">
              구매
            </button>
          </div>
        </div>
        <div v-if="!filteredItems.length" class="empty-state">판매 중인 아이템이 없습니다.</div>
      </div>

      <!-- 인벤토리 탭 -->
      <div v-else class="item-grid">
        <div
          v-for="inv in filteredInventory"
          :key="inv.inventoryId"
          class="item-box"
          :class="{ equipped: inv.isEquipped }"
        >
          <div class="item-top">
            <span class="slot-tag">{{ inv.slotType }}</span>
            <span v-if="inv.isEquipped" class="eq-badge">장착 중</span>
          </div>
          <div class="item-name">{{ inv.itemName }}</div>
          <div class="item-desc">{{ inv.itemCode }}</div>
          <div class="item-footer">
            <span class="asset-hint">{{ inv.assetUrl ? '3D 에셋 연동' : '기본 아이템' }}</span>
            <button
              class="action-btn"
              :class="inv.isEquipped ? 'unequip' : 'gold'"
              @click="handleToggleEquip(inv)"
            >
              {{ inv.isEquipped ? '해제' : '장착' }}
            </button>
          </div>
        </div>
        <div v-if="!filteredInventory.length" class="empty-state">보유한 아이템이 없습니다.</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.72);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 95;
}
.shop-card {
  width: min(760px, calc(100vw - 32px));
  max-height: 82vh;
  padding: 22px 24px;
  border-radius: 16px;
  background: #0f151e;
  border: 1px solid rgba(212, 175, 55, 0.45);
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}
.modal-header h3 {
  margin: 0 0 4px;
  color: #f5d77f;
  letter-spacing: 1px;
}
.sub-info {
  font-size: 13px;
  color: #94a3b8;
}
.sub-info strong {
  color: #fff;
}
.close-btn {
  background: transparent;
  border: none;
  color: #94a3b8;
  font-size: 20px;
  cursor: pointer;
}
.top-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.top-tabs button {
  padding: 10px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.04);
  color: #cbd5e1;
  font-weight: 600;
  cursor: pointer;
}
.top-tabs button.active {
  border-color: #d4af37;
  background: rgba(212, 175, 55, 0.2);
  color: #fef08a;
}
.slot-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.slot-filters button {
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: transparent;
  color: #94a3b8;
  font-size: 12px;
  cursor: pointer;
}
.slot-filters button.active {
  border-color: #f5d77f;
  color: #f5d77f;
  background: rgba(212, 175, 55, 0.14);
}
.item-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 12px;
  overflow-y: auto;
  padding-right: 4px;
}
.item-box {
  padding: 14px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.12);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.item-box.equipped {
  border-color: #4ade80;
  background: rgba(22, 163, 74, 0.12);
}
.item-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11px;
}
.slot-tag {
  padding: 2px 7px;
  border-radius: 4px;
  background: rgba(212, 175, 55, 0.18);
  color: #f5d77f;
  font-weight: 700;
}
.vip-req {
  color: #94a3b8;
}
.eq-badge {
  color: #4ade80;
  font-weight: 700;
}
.item-name {
  font-size: 15px;
  font-weight: 700;
  color: #f8fafc;
}
.item-desc {
  font-size: 12px;
  color: #94a3b8;
  min-height: 28px;
}
.item-footer {
  margin-top: auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.price {
  font-size: 13px;
  font-weight: 700;
  color: #facc15;
}
.asset-hint {
  font-size: 11px;
  color: #64748b;
}
.action-btn {
  padding: 6px 12px;
  border-radius: 7px;
  border: none;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.action-btn.gold {
  background: linear-gradient(135deg, #d4af37, #f5d77f);
  color: #111;
}
.action-btn.owned {
  background: rgba(255, 255, 255, 0.1);
  color: #94a3b8;
  cursor: default;
}
.action-btn.unequip {
  background: rgba(248, 113, 113, 0.2);
  border: 1px solid rgba(248, 113, 113, 0.5);
  color: #fecaca;
}
.empty-state {
  grid-column: 1 / -1;
  text-align: center;
  padding: 36px 0;
  color: #94a3b8;
  font-size: 14px;
}
</style>