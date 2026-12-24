<script setup>
defineProps({
  list: { type: Array, required: true },
  currentLabel: String,
  previewCards: Array,
  imageFor: Function,
  thumbFor: Function,
  discard: Boolean,
});
function matched(j, label) {
  if (!label) return false;
  if (j.name.includes('장땡') && /땡\$/.test(label) && !label.includes('광땡')) return true;
  if (j.name.includes('갑오') && /끗|망통|갑오/.test(label)) return true;
  return j.name.split(' / ').includes(label);
}
</script>
<template>
  <aside class="seotda-scroll" tabindex="0" aria-label="섯다 족보">
    <div class="scroll-rod top-rod"></div>
    <div class="scroll-paper">
      <header><small>섯다 패 도감</small><h3>족보</h3><span v-if="currentLabel" class="my-rank">{{ currentLabel }}</span></header>
      <section v-if="discard" class="paper-preview">
        <span>남을 패 미리보기</span>
        <img v-for="(card,index) in previewCards" :key="index" :src="imageFor(card)" alt="남은 카드" />
      </section>
      <ol class="paper-list">
        <li v-for="j in list" :key="j.name" :class="{ matching: matched(j,currentLabel) }">
          <span class="rank">{{ j.rank }}</span>
          <div class="paper-cards"><img v-for="(t,i) in j.thumbs" :key="i" :src="thumbFor(t)" alt="" /></div>
          <div><b>{{ j.name }}</b><small>{{ j.desc }}</small></div>
        </li>
      </ol>
    </div>
    <div class="scroll-rod bottom-rod"></div>
  </aside>
</template>
<style scoped>
.seotda-scroll{position:absolute;top:8px;right:8px;bottom:10px;width:clamp(250px,25vw,370px);display:flex;flex-direction:column;z-index:15;opacity:.34;transition:opacity .25s;outline:none;filter:drop-shadow(0 8px 13px #160c07bd);font-family:'Noto Sans KR',sans-serif}
.seotda-scroll:hover,.seotda-scroll:focus-within,.seotda-scroll:focus{opacity:1}
.scroll-paper{background:#d6b079 url('/images/seotda/scroll-paper.jpg') center/175% 280%;color:#382011;border-inline:1px solid #895c32;padding:9px 13px 8px;min-height:0;overflow:auto;scrollbar-color:#8c582b #d7b37e;scrollbar-width:thin;flex:1;box-shadow:inset 9px 0 18px #7c442d4d,inset -9px 0 18px #7c442d4d}
.scroll-rod{flex:0 0 15px;position:relative;margin:0 -8px;background:linear-gradient(0deg,#291208,#6b411d 32%,#b58248 51%,#633a1d 70%,#28150b);border-radius:6px;box-shadow:0 3px 6px #29170c98;z-index:1}
.scroll-rod:before,.scroll-rod:after{content:'';position:absolute;width:14px;top:-2px;bottom:-2px;border-radius:6px;background:linear-gradient(90deg,#382012,#ad8350 48%,#422619)}
.scroll-rod:before{left:-5px}.scroll-rod:after{right:-5px}
.scroll-paper header{display:grid;justify-items:center;padding-bottom:5px;border-bottom:2px double #78512e95;margin-bottom:4px}
.scroll-paper header small{font-size:13px;letter-spacing:.18em;font-weight:700;color:#684728}
.scroll-paper h3{font:900 32px/1.2 'Noto Sans KR','Noto Serif KR',serif;letter-spacing:.18em;margin:2px 0 3px}
.my-rank{font-size:15px;font-weight:900;border-bottom:1px solid #965123;color:#8b2117;padding:1px 6px}
.paper-list{list-style:none;padding:0;margin:0;display:grid;gap:2px}
.paper-list li{display:grid;grid-template-columns:32px 53px minmax(0,1fr);gap:6px;align-items:center;padding:4px 3px;border-bottom:1px solid #79512f38}
.paper-list li.matching{background:#fff0a57d;box-shadow:inset 0 0 0 1px #ad7628;border-radius:4px}
.rank{font-size:14px;font-weight:900;color:#7b351f}
.paper-cards{display:flex;gap:3px}
.paper-cards img{width:20px;height:31px;border-radius:3px;object-fit:fill;border:1px solid #a46d44}
.paper-list b{font:900 16px/1.15 'Noto Sans KR',sans-serif;display:block}
.paper-list small{font:500 13px/1.3 'Noto Sans KR',sans-serif;color:#694a31;display:block;margin-top:3px}
.paper-preview{display:flex;align-items:center;gap:6px;margin-bottom:6px;font-size:13px;font-weight:700}
.paper-preview img{width:25px;height:38px;border-radius:3px}
</style>