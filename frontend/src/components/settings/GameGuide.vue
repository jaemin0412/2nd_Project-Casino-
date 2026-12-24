<script setup>
import { computed, onMounted, ref } from 'vue';
import { commonKeys, defaultMouse, gameControls, keyAliases, keyboardRows, keyLabel, skinControls } from '../../settings/guideData.js';
import { localized, t } from '../../settings/i18n.js';

const props = defineProps({ context: { type: Object, required: true } });
const emit = defineEmits(['close']);
const dialog = ref(null);
const tab = ref(props.context.game === 'lobby' ? 'common' : 'game');
const selected = ref('');
const tabs = ['common', 'game', 'skin'];
const roomLabels = {
  'entrance-room': 'entrance', 'baccarat-room': 'baccarat', 'roulette-room': 'roulette',
  'blackjack-room': 'blackjack', 'slot-room': 'slot', 'poker-room': 'dice', 'holdem-room': 'holdem',
  'vip-lounge-room': 'vipLounge', 'vip-pool-room': 'vipPool',
};
const contextLabel = computed(() => {
  const { game, room } = props.context;
  return ['lobby', 'room'].includes(game) ? roomLabels[room] || game : game;
});
const game = computed(() => gameControls[props.context.game] ?? (props.context.room ? gameControls.room : null));
const skin = computed(() => skinControls[props.context.skin]);
const bindings = computed(() => ({ common: commonKeys, game: game.value?.keys, skin: skin.value?.keys }));

const keyCode = code => keyAliases[code] || code;
const hasKey = code => Boolean(bindings.value[tab.value]?.[keyCode(code)]);
const description = computed(() => selected.value
  ? localized(bindings.value[tab.value]?.[keyCode(selected.value)]) || t('noKey')
  : t('chooseKey'));

function select(code, followAction = false) {
  if (followAction && !hasKey(code)) {
    const order = ['game', 'skin', 'common'];
    const contextTab = order.find(section => bindings.value[section]?.[keyCode(code)]);
    if (contextTab) tab.value = contextTab;
  }
  selected.value = code;
}
function chooseTab(value) {
  tab.value = value;
  selected.value = '';
}
function handleKey(event, code) {
  if (code === 'Escape') {
    if (!event.repeat) close();
    return false;
  }
  if (code === 'Tab') {
    select(code);
    return true;
  }
  if (['Enter', 'Space'].includes(code) && event.target?.closest?.('button')) return true;
  if (keyboardRows.some(row => row.includes(code))) select(code, true);
  return false;
}
function close() {
  dialog.value?.close();
  emit('close');
}
defineExpose({ handleKey });
onMounted(() => dialog.value?.showModal());
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" class="casino-menu guide-menu" aria-labelledby="game-guide-title" @cancel.prevent="close">
      <header class="menu-heading">
        <h2 id="game-guide-title" tabindex="-1" autofocus>{{ t('guide') }}</h2>
        <span>{{ t(contextLabel) }}<template v-if="skin"> · {{ t(skin.name) }}</template></span>
      </header>
      <div class="menu-tabs" role="group" :aria-label="t('guide')">
        <button v-for="section in tabs" :key="section" type="button" :aria-pressed="tab === section"
          @click="chooseTab(section)">{{ t(section) }}</button>
      </div>

      <div class="menu-body">
        <div class="keyboard-pan">
          <div class="keyboard" :aria-label="t('keyboard')">
            <div v-for="(row, index) in keyboardRows" :key="index" class="keyboard-row" :class="'row-' + index">
              <button v-for="code in row" :key="code" type="button" data-guide-key
                :class="{ available: hasKey(code), wide: !/^(Key|Digit)/.test(code), space: code === 'Space' }"
                :aria-pressed="selected === code" @click="select(code)">
                {{ keyLabel(code) }}
              </button>
            </div>
          </div>
        </div>
        <section class="key-description" aria-live="polite">
          <strong v-if="selected">{{ keyLabel(selected) }}</strong>
          <p>{{ description }}</p>
        </section>
        <section v-if="tab === 'common'" class="guide-details">
          <h3>{{ t('keyboard') }}</h3>
          <p>{{ localized(defaultMouse) }}</p>
        </section>
        <section v-if="tab === 'game' && game?.mouse" class="guide-details">
          <h3>{{ t('keyboard') }}</h3>
          <p>{{ localized(game.mouse) }}</p>
        </section>
        <section v-if="tab === 'game' && game?.camera" class="guide-details">
          <h3>{{ t('camera') }}</h3>
          <p>{{ localized(game.camera) }}</p>
        </section>
        <p v-if="tab === 'skin' && !skin">{{ t('noSkin') }}</p>
      </div>
      <footer class="menu-footer">
        <button type="button" @click="close">{{ t('close') }} (Esc)</button>
      </footer>
    </dialog>
  </Teleport>
</template>

<style src="./casinoMenu.css"></style>
