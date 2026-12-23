import { computed, nextTick, onBeforeUnmount, ref } from 'vue';
import { moneyTier, newActionLogs } from './seotdaVisuals.js';
import { SeotdaAudio } from './SeotdaAudio.js';

const DISCARD_DURATION = 10000;
const DEAL_DURATION = 550;
const DEAL_STEP = 155;
const THIRD_FOCUS_DURATION = 2700;

export function useSeotdaPresentation(root, onTimeout) {
  const audio = new SeotdaAudio();
  const flights = ref([]);
  const popups = ref([]);
  const pendingCards = ref({});
  const extraThird = ref({});
  const peekCardId = ref(null);
  const potCollected = ref(false);
  const soundEnabled = ref(true);
  const remainingMs = ref(DISCARD_DURATION);
  const discardRunning = ref(false);
  const dealing = computed(() => Object.keys(pendingCards.value).length > 0 || Boolean(peekCardId.value));
  const timers = new Set();
  let previous = null;
  let serial = 0;
  let resultHand = null;
  let deadline = 0;
  let discardKey = '';
  let deadlineTimer = null;
  let timeoutSent = false;
  let lastTick = 4;
  let ownThirdReadyAt = 0;
  let disposed = false;

  const later = (fn, delay) => {
    if (disposed) return;
    const timer = setTimeout(() => { timers.delete(timer); fn(); }, delay);
    timers.add(timer);
    return timer;
  };
  function clearEffects() {
    timers.forEach(clearTimeout);
    timers.clear();
    flights.value = [];
    popups.value = [];
    pendingCards.value = {};
    extraThird.value = {};
    peekCardId.value = null;
    ownThirdReadyAt = 0;
    potCollected.value = false;
  }
  function point(selector) {
    const base = root.value?.getBoundingClientRect();
    const box = root.value?.querySelector(selector)?.getBoundingClientRect();
    if (!base || !box) return null;
    return { x: box.left + box.width / 2 - base.left, y: box.top + box.height / 2 - base.top };
  }
  function seatPoint(seatIndex, cardIndex) {
    const selector = '[data-seat-index="' + seatIndex + '"]';
    return (cardIndex == null ? null : point(selector + ' [data-card-index="' + cardIndex + '"]')) || point(selector + ' .seat-cards') || point(selector);
  }
  function fly(from, to, kind, tier = '', duration = DEAL_DURATION) {
    if (!from || !to) return;
    const id = ++serial;
    flights.value.push({ id, from, to, kind, tier, duration });
    later(() => { flights.value = flights.value.filter(item => item.id !== id); }, duration + 40);
  }
  function popup(seatIndex, type) {
    const selector = '[data-seat-index="' + seatIndex + '"]';
    const base = root.value?.getBoundingClientRect();
    const box = root.value?.querySelector(selector)?.getBoundingClientRect();
    if (!base || !box) return;
    const center = box.left + box.width / 2 - base.left;
    const edge = center < base.width / 2 ? box.right - base.left : box.left - base.left;
    const anchor = { x: edge + (center < base.width / 2 ? -55 : 55), y: box.top - base.top + box.height * .36 };
    const id = ++serial;
    popups.value.push({ id, type, anchor });
    later(() => { popups.value = popups.value.filter(item => item.id !== id); }, 1550);
  }

  function deal(cards, third = false) {
    cards.forEach(({ seat, index }, order) => {
      if (third && seat.isHuman) ownThirdReadyAt = performance.now() + order * DEAL_STEP + DEAL_DURATION + THIRD_FOCUS_DURATION + 320;
      pendingCards.value[seat.seatIndex + ':' + index] = true;
      if (third && seat.cards.length < 3) extraThird.value[seat.seatIndex] = true;
    });
    nextTick(() => cards.forEach(({ seat, index }, i) => {
      later(() => {
        fly(point('.seotda-deck'), seatPoint(seat.seatIndex, index), 'card');
        audio.deal();
        later(() => {
          delete pendingCards.value[seat.seatIndex + ':' + index];
          if (third && seat.isHuman && seat.cards[2]?.id) {
            peekCardId.value = String(seat.cards[2].id);
            later(() => { peekCardId.value = null; }, THIRD_FOCUS_DURATION);
          }
          if (third && extraThird.value[seat.seatIndex]) {
            later(() => { delete extraThird.value[seat.seatIndex]; }, 900);
          }
        }, DEAL_DURATION);
      }, i * DEAL_STEP);
    }));
  }

  function animateContribution(seat, amount, type) {
    if (amount > 0) {
      const tier = moneyTier(amount);
      const from = seatPoint(seat.seatIndex), to = point('.seotda-pot-pile');
      const count = Math.min(5, Math.max(1, Math.ceil(amount / 1000)));
      for (let i = 0; i < count; i++) later(() => fly(from, to && { x: to.x + (i - 2) * 15, y: to.y + (i % 2) * 8 }, 'money', tier, 540), i * 45);
      audio.action(type, amount, tier);
    } else if (type !== 'ANTE') audio.action(type, 0, '');
    if (type !== 'ANTE') popup(seat.seatIndex, type);
    if (type === 'FOLD') fly(seatPoint(seat.seatIndex), point('.seotda-deck'), 'card', '', 430);
  }

  function sync(state, seats, isFirstSync) {
    const game = state.game || {};
    const hand = Number(state.handNo || 0);
    const phase = game.phase || game.street || 'IDLE';
    const snapshot = { hand, phase, logs: game.logs || [], seats: seats.map(s => ({ ...s, cards: [...s.cards] })) };
    if (!previous || isFirstSync) {
      previous = snapshot;
      return;
    }
    const old = previous;
    previous = snapshot;
    const newHand = hand !== old.hand;
    const eligible = seats.filter(s => !s.isEmpty && !s.folded && s.cards.length > 0);
    if (newHand) {
      clearEffects();
      resultHand = null;
      const n = Math.max(1, seats.length);
      const ordered = [...eligible].sort((a, b) => ((a.seatIndex - game.dealerIdx + n - 1) % n) - ((b.seatIndex - game.dealerIdx + n - 1) % n));
      deal([0, 1].flatMap(index => ordered.filter(s => s.cards.length > index).map(seat => ({ seat, index }))));
    }
    if (hand > 0 && (newHand || old.phase === 'BETTING_1') && ['DISCARD_ONE', 'BETTING_FINAL'].includes(phase)) {
      // Bots may already have discarded on the server. Show their received third card as a temporary back.
      const wasPlaying = newHand ? eligible : old.seats.filter(s => !s.isEmpty && !s.folded);
      const recipients = eligible.filter(s => wasPlaying.some(p => p.seatIndex === s.seatIndex));
      deal(recipients.map(seat => ({ seat, index: 2 })), true);
    }
    const actions = newActionLogs(snapshot.logs, old.logs, state.seats);
    const contributions = new Map(seats.map(s => [s.seatIndex, Math.max(0, s.potContribution - (newHand ? 0 : old.seats.find(p => p.seatIndex === s.seatIndex)?.potContribution || 0))]));
    nextTick(() => {
      if (disposed) return;
      for (const seat of seats) {
        const action = actions.filter(a => a.seatIndex === seat.seatIndex).at(-1);
        const amount = contributions.get(seat.seatIndex) || 0;
        if (action || amount > 0) animateContribution(seat, amount, seat.stack === 0 && amount > 0 ? 'ALLIN' : action?.type || 'ANTE');
      }
      if (game.winnerShowcase && resultHand !== hand) {
        resultHand = hand;
        const names = String(game.winnerShowcase.winnerName || '').split(' & ');
        const winners = seats.filter(s => names.includes(s.name));
        const amount = Number(game.winnerShowcase.pot || 0);
        audio.result();
        later(() => { potCollected.value = true; }, 1100);
        for (const winner of winners) {
          for (let i = 0; i < 5; i++) later(() => fly(point('.seotda-pot-pile'), seatPoint(winner.seatIndex), 'money', moneyTier(amount), 780), i * 90);
        }
      }
    });
  }

  function tickDeadline() {
    remainingMs.value = Math.min(DISCARD_DURATION, Math.max(0, deadline - performance.now()));
    const seconds = Math.ceil(remainingMs.value / 1000);
    if (seconds > 0 && seconds <= 3 && seconds !== lastTick) { lastTick = seconds; audio.tick(); }
    if (remainingMs.value <= 0) {
      clearInterval(deadlineTimer);
      deadlineTimer = null;
      if (!timeoutSent) timeoutSent = onTimeout() !== false;
    }
  }
  function armDiscard(handKey, active) {
    if (!active) {
      clearInterval(deadlineTimer);
      deadlineTimer = null;
      discardRunning.value = false;
      discardKey = '';
      return;
    }
    if (handKey === discardKey) {
      if (!timeoutSent && remainingMs.value <= 0) tickDeadline();
      return;
    }
    discardKey = handKey;
    discardRunning.value = true;
    timeoutSent = false;
    lastTick = 4;
    deadline = Math.max(performance.now(), ownThirdReadyAt) + DISCARD_DURATION;
    remainingMs.value = DISCARD_DURATION;
    clearInterval(deadlineTimer);
    deadlineTimer = setInterval(tickDeadline, 40);
  }
  function toggleAudio() {
    soundEnabled.value = !soundEnabled.value;
    audio.setEnabled(soundEnabled.value);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    clearEffects();
    clearInterval(deadlineTimer);
    deadlineTimer = null;
    audio.dispose();
  }
  onBeforeUnmount(dispose);
  return { flights, popups, pendingCards, extraThird, peekCardId, potCollected, remainingMs, discardRunning, dealing, soundEnabled, sync, armDiscard, unlockAudio: () => audio.unlock(), toggleAudio, dispose };
}
