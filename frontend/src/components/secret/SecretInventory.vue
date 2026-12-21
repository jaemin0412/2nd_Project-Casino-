<template>
  <Teleport to="body">
    <div class="inventory-shade" @click.self="$emit('close')">
      <section class="inventory" role="dialog" aria-modal="true" aria-label="내 인벤토리">
        <header><div><small>CASH-NO COLLECTION</small><h2>INVENTORY <span>내 인벤토리</span></h2></div><button @click="$emit('close')">닫기 (I / ESC)</button></header>
        <div class="inventory-grid">
          <div>
            <h3>비밀방 열쇠</h3>
            <div class="keys">
              <div v-for="key in order" :key="key" :class="['key-card',{owned:owned.includes(key)}]">
                <span class="key-icon">⚿</span><strong>{{ key.replace('KEY_','') }} 열쇠</strong><small>{{ owned.includes(key) ? '보유 중' : '미획득' }}</small>
              </div>
            </div>
            <h3>열쇠 조각</h3>
            <div v-if="state?.nextKey" class="fragment-box">
              <strong>{{ state.nextKey.replace('KEY_','') }} 열쇠 조각 {{ state.fragments }} / 7</strong>
              <div class="fragments"><span v-for="n in 7" :key="n" :class="{collected:n<=state.fragments}">◆</span></div>
              <button class="craft" :disabled="busy || state.fragments<7" @click="$emit('craft')">열쇠 조합하기</button>
            </div>
            <p v-else-if="state">모든 비밀방 열쇠를 획득했습니다.</p>
            <p v-else>인벤토리를 불러오는 중입니다.</p>
            <h3>보유 아이템</h3><div class="skins"><span v-for="item in inventoryItems" :key="item.itemCode">{{item.itemName}} {{item.equipped?'· 장착 중':''}}</span><p v-if="!inventoryItems.length">보유한 아이템이 없습니다.</p></div>
          </div>
          <div>
            <h3>오늘의 열쇠 미션 <small>{{completeCount}} / 5</small></h3>
            <p>5개 과제를 모두 완료하면 하루에 조각 한 개를 얻습니다.</p>
            <div v-for="task in state?.tasks || []" :key="task.title" class="task">
              <span>{{task.complete?'✓':'○'}}</span><div><strong>{{task.title}}</strong><small>{{Math.min(task.progress,task.target).toLocaleString()}} / {{task.target.toLocaleString()}}</small><div class="track"><div :style="{width:Math.min(100,task.progress/task.target*100)+'%'}"></div></div></div>
            </div>
            <p v-if="state?.todayGranted" class="success">오늘의 조각을 획득했습니다.</p>
            <button :disabled="busy" @click="$emit('refresh')">{{busy?'확인 중…':'진행도 갱신'}}</button>
            <p v-if="error" class="error">{{error}}</p>
          </div>
        </div>
      </section>
    </div>
  </Teleport>
</template>
<script setup>
import { computed } from 'vue';
const props=defineProps({state:Object,busy:Boolean,error:String,skins:{type:Array,default:()=>[]}});
defineEmits(['close','refresh','craft']);
const order=['KEY_BG','KEY_JM','KEY_JS'];
const inventoryItems=computed(()=>props.state?.inventory || props.skins);
const owned=computed(()=>props.state?.ownedKeys||[]);
const completeCount=computed(()=>props.state?.tasks?.filter(t=>t.complete).length||0);
</script>
<style scoped>
.inventory-shade{position:fixed;inset:0;z-index:190;background:#02050ad9;display:grid;place-items:center;padding:20px;color:#e8dfca;font-family:system-ui,sans-serif}
.inventory{width:min(940px,100%);max-height:90dvh;overflow:auto;box-sizing:border-box;background:linear-gradient(135deg,#17252b,#10151c);border:1px solid #ad9160;border-radius:15px;padding:26px;box-shadow:0 20px 80px #000b}
header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #aa925b66;padding-bottom:15px;margin-bottom:18px}header small{color:#d6bd87;letter-spacing:.15em}h2{margin:5px 0;color:#f3d38d;font-size:30px;letter-spacing:.06em}h2 span{font-size:14px;letter-spacing:0}h3{color:#e9cc91;font-size:17px;margin:16px 0 10px}h3 small{float:right;color:#a7d8b3}.inventory-grid{display:grid;grid-template-columns:1fr 1fr;gap:30px}
button{cursor:pointer;background:#27333b;border:1px solid #837650;color:#eadcb8;border-radius:7px;padding:10px 14px;font-weight:700}button:disabled{opacity:.42;cursor:default}.keys{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.key-card{display:grid;gap:6px;place-items:center;padding:14px 5px;background:#151f25;border:1px solid #3d4b50;border-radius:10px;color:#99a3a8}.key-card.owned{border-color:#d6ae65;color:#ffe0a6;background:#403421}.key-icon{font-size:34px}.key-card small{font-size:11px}.fragment-box{border:1px solid #7e704c;border-radius:10px;padding:14px;background:#0c2024}.fragments{display:flex;justify-content:space-between;gap:5px;margin:16px 0;color:#45525a;font-size:26px}.fragments .collected{color:#ffda80;text-shadow:0 0 8px #dfbb60}.craft{width:100%;background:linear-gradient(#f8d994,#a67832);color:#21170a}.task{display:grid;grid-template-columns:24px 1fr;gap:8px;background:#1c2b32;padding:11px;border-radius:8px;margin:8px 0}.task small{display:block;color:#b0c1c5;margin-top:3px}.track{height:5px;background:#33454d;border-radius:8px;margin-top:7px;overflow:hidden}.track div{height:100%;background:#e3c47b}.skins{display:flex;gap:7px;flex-wrap:wrap}.skins span{padding:7px 10px;background:#22323a;border-radius:6px}.success{color:#afe3b0}.error{color:#ff9999}p{font-size:14px;color:#b9c7c9}
@media(max-width:650px){.inventory-grid{grid-template-columns:1fr;gap:10px}.inventory{padding:14px}}
</style>
