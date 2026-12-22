<template>
  <Teleport to="body">
    <div class="skin-shade" @click.self="emit('close')">
      <section class="skin-dialog" role="dialog" aria-modal="true" aria-label="스킨 상점 및 옷장">
        <header>
          <div><small>CASH-NO · SIGNATURE COLLECTION</small><h1>WARDROBE <span>스킨 옷장</span></h1></div>
          <button class="close" @click="emit('close')" aria-label="닫기">×</button>
        </header>
        <nav class="tabs">
          <button :class="{selected:tab==='shop'}" @click="tab='shop'">스킨 상점</button>
          <button :class="{selected:tab==='owned'}" @click="tab='owned'">내 옷장</button>
          <strong>{{ balance == null ? '잔액 확인 중' : '$' + balance.toLocaleString() }} <small>CHIPS</small></strong>
        </nav>
        <div class="body">
          <IronManPreview v-if="['IRONMAN','SASUKE','HULK'].includes(selected?.itemCode)" :key="selected.itemCode" :skin-code="selected.itemCode"/>
          <div v-else class="empty-preview">보유한 스킨을 선택해주세요.</div>
          <div class="details">
            <div class="catalog">
              <button v-for="item in visibleItems" :key="item.itemCode" :class="{selected:item.itemCode===selectedCode}" @click="selectedCode=item.itemCode">
                <span>{{ item.itemName }}</span><small>{{ item.equipped?'장착 중':item.inventoryId?'보유':'$'+item.priceChips.toLocaleString() }}</small>
              </button>
              <p v-if="!visibleItems.length">{{busy?'불러오는 중…':tab==='owned'?'구매한 스킨이 없습니다.':'판매 중인 스킨이 없습니다.'}}</p>
            </div>
            <template v-if="selected">
              <div class="skin-name"><small>AVATAR SKIN</small><h2>{{selected.itemName}}</h2></div>
              <div v-if="selected.itemCode==='SASUKE'" class="moves"><span><b>RUN</b> 닌자 달리기</span><span><b>SPACE ×2</b> 더블 점프</span><span><b>F</b> 치도리 · <b>G</b> 화둔</span><span><b>R</b> 기린 궁극기</span></div>
              <div v-else-if="selected.itemCode==='HULK'" class="moves"><span><b>T</b> 변신 / 복귀</span><span><b>F</b> 펀치 · <b>G</b> 포효</span><span><b>R</b> 감마 폭발</span><span><b>SPACE</b> 강화 점프</span></div>
              <div v-else class="moves"><span><b>T</b> 나노테크 슈트 변신 / 복귀</span><span><b>F</b> 리펄서 빔 · <b>G</b> 마이크로 미사일</span><span><b>R</b> 인피니티 스냅</span><span><b>FLIGHT</b> 더블 스페이스로 비행</span><span><b>CONTROL</b> 비행 중 Space 상승 · C 하강</span></div>
              <button v-if="!selected.inventoryId && tab==='shop'" class="gold" :disabled="busy || balance===null || balance<selected.priceChips" @click="purchase(selected.itemCode)">구매 · ${{selected.priceChips.toLocaleString()}}</button>
              <p v-if="!selected.inventoryId && balance!==null && balance<selected.priceChips" class="warning">보유 칩이 부족합니다.</p>
              <button v-else-if="tab==='shop' && selected.inventoryId" class="gold" @click="tab='owned'">옷장으로 이동</button>
              <button v-if="tab==='owned'" class="gold" :disabled="busy || selected.equipped" @click="emit('equip',selected.itemCode)">{{selected.equipped?'장착 중':'스킨 장착'}}</button>
            </template>
            <button v-if="tab==='owned' && equippedCode" class="secondary" :disabled="busy" @click="emit('unequip')">기본 외형으로 돌아가기</button>
            <p v-if="error" class="warning" role="status">{{error}}</p>
          </div>
        </div>
        <footer><span>구매한 스킨은 옷장에 보관됩니다.</span><button @click="emit('close')">닫기 (Esc)</button></footer>
      </section>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import IronManPreview from './IronManPreview.vue';
const props=defineProps({items:{type:Array,default:()=>[]},balance:Number,busy:Boolean,error:String,equippedCode:String});
const emit=defineEmits(['close','purchase','equip','unequip']);
const tab=ref('shop'),selectedCode=ref('IRONMAN');
const visibleItems=computed(()=>tab.value==='owned'?props.items.filter(item=>item.inventoryId):props.items);
const selected=computed(()=>visibleItems.value.find(item=>item.itemCode===selectedCode.value)||visibleItems.value[0]);
watch(selected,item=>{if(item)selectedCode.value=item.itemCode;});
function purchase(code){emit('purchase',code);}
function keydown(event){if(event.code==='Escape'){event.preventDefault();event.stopPropagation();emit('close');}}
onMounted(()=>window.addEventListener('keydown',keydown,true));
onBeforeUnmount(()=>window.removeEventListener('keydown',keydown,true));
</script>

<style scoped>
.skin-shade { position:fixed;inset:0;z-index:180;background:#050b11d9;display:grid;place-items:center;padding:18px;color:#f0e2c3;font-family:system-ui,sans-serif; }
.skin-dialog { width:min(900px,100%);max-height:90dvh;overflow:auto;box-sizing:border-box;display:grid;gap:18px;background:linear-gradient(145deg,#252a31,#10161c);border:1px solid #b59762;border-radius:16px;padding:clamp(18px,3vw,30px);box-shadow:0 24px 100px #000b; }
header,nav,footer { display:flex;align-items:center;justify-content:space-between;gap:12px; }
header small,.skin-name small{color:#dbb879;letter-spacing:.12em;font-size:.72rem;}
h1,h2{margin:5px 0;color:#ffdc9a;}h1{font-size:clamp(1.4rem,3vw,2rem);letter-spacing:.08em;}h1 span{font-size:.85rem;letter-spacing:0;color:#d9cba8;}
button{border:1px solid #bda47466;border-radius:8px;background:#232c34;color:#f4e4bf;padding:11px 14px;cursor:pointer;font-weight:650;}
button:disabled{opacity:.45;cursor:default;} .close{font-size:1.6rem;line-height:1;padding:6px 12px;}
.tabs{justify-content:flex-start;border-bottom:1px solid #bda47444;padding-bottom:12px;flex-wrap:wrap}.tabs strong{margin-left:auto;color:#f8d58a;}
.selected,.catalog .selected{border-color:#e8c27c;background:#51402b;color:#fff0c7;}
.body{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:18px;}
.details{display:grid;align-content:start;gap:13px;}
.catalog{display:grid;gap:6px;max-height:145px;overflow:auto;}.catalog button{display:flex;justify-content:space-between;gap:12px;}.catalog small{color:#d8c7a2;}
.moves{display:grid;gap:8px;font-size:.84rem;color:#d6dadd;}.moves b{display:inline-block;min-width:73px;color:#edca91;font-size:.7rem;letter-spacing:.06em;}
.gold{background:linear-gradient(#ffe4a4,#c18b3c);color:#281b0d;border-color:#ffdea0;min-height:44px;}
.warning{color:#ff9d9d;font-size:.85rem;margin:0;}.empty-preview{min-height:280px;display:grid;place-content:center;background:#131c23;border-radius:12px;}
footer{border-top:1px solid #bda47444;padding-top:12px;color:#bcbfc0;font-size:.8rem;}
@media(max-width:640px){.body{grid-template-columns:1fr;}.skin-dialog{gap:12px;}.tabs strong{margin-left:0;}.preview{min-height:220px;}}
@media(max-height:700px){.skin-dialog{gap:10px;padding:16px}.tabs{padding-bottom:8px}footer{padding-top:8px}.details{gap:8px}.moves{gap:5px}.skin-name h2{font-size:1.25rem}.catalog{max-height:100px}}
</style>