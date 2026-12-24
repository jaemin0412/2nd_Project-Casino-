import { shallowRef } from 'vue';

export const activeMenu = shallowRef(null);
let keyboardHandler;
let release;

export function openGameMenu(kind, trigger, handleKey) {
  if (activeMenu.value) return false;
  activeMenu.value = kind;
  keyboardHandler = handleKey;
  release = () => trigger?.isConnected && trigger.focus({ preventScroll: true });
  if (document.pointerLockElement) document.exitPointerLock?.();
  return true;
}

export function closeGameMenu({ restoreFocus = true } = {}) {
  activeMenu.value = null;
  keyboardHandler = undefined;
  const focus = release;
  release = undefined;
  if (restoreFocus) queueMicrotask(() => focus?.());
}

const suppressedKeys = new Set();
const punctuationCodes = {
  ' ': 'Space', '-': 'Minus', '=': 'Equal', '[': 'BracketLeft', ']': 'BracketRight',
  ';': 'Semicolon', "'": 'Quote', ',': 'Comma', '.': 'Period', '/': 'Slash',
  Shift: 'ShiftLeft', Control: 'ControlLeft', Alt: 'AltLeft',
};

function keyboardCode(event) {
  if (event.code && event.code !== 'Unidentified') return event.code;
  const key = event.key || '';
  if (/^[a-z]$/i.test(key)) return 'Key' + key.toUpperCase();
  if (/^[0-9]$/.test(key)) return 'Digit' + key;
  return punctuationCodes[key] || key;
}

function protect(event) {
  const code = keyboardCode(event);
  if (event.type === 'keyup' && suppressedKeys.delete(code)) {
    event.stopImmediatePropagation();
    return;
  }
  if (!activeMenu.value) {
    if (event.type === 'keydown' && suppressedKeys.has(code)) {
      event.stopImmediatePropagation();
      event.preventDefault();
    }
    return;
  }
  event.stopImmediatePropagation();
  if (event.type === 'keyup') return;
  suppressedKeys.add(code);
  const keepDefault = keyboardHandler?.(event, code) ?? allowMenuDefault(event, code);
  if (!keepDefault) event.preventDefault();
}

export function allowMenuDefault(event, code = keyboardCode(event)) {
  if (code === 'Tab') return true;
  const target = event.target;
  if (target?.closest?.('select, input[type="range"]')) return true;
  return ['Enter', 'Space'].includes(code) && !!target?.closest?.('button');
}

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', protect, true);
  window.addEventListener('keyup', protect, true);
  window.addEventListener('blur', () => suppressedKeys.clear());
}
