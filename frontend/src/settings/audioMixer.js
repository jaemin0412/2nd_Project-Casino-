import { watch } from 'vue';
import { preferences } from './preferences.js';

const outputs = new Set();
const registrations = new WeakMap();
const collected = new FinalizationRegistry(entry => outputs.delete(entry));
const buses = new WeakMap();

export function outputLevel(channel = 'master') {
  const p = preferences.value;
  const master = p.masterMuted ? 0 : p.master / 100;
  if (channel === 'master') return master;
  return master * (p[channel + 'Muted'] ? 0 : p[channel] / 100);
}

function apply(target, entry) {
  const level = outputLevel(entry.channel) * entry.base;
  if (entry.isGain) target.gain.value = level;
  else target.volume = Math.max(0, Math.min(1, level));
}

function register(target, base, channel, isGain = false) {
  let entry = registrations.get(target);
  if (!entry) {
    entry = { target: new WeakRef(target), isGain };
    registrations.set(target, entry);
    outputs.add(entry);
    collected.register(target, entry);
  }
  entry.base = base;
  entry.channel = channel;
  apply(target, entry);
  return target;
}

watch(() => {
  const p = preferences.value;
  return [p.master, p.music, p.character, p.masterMuted, p.musicMuted, p.characterMuted].join();
}, () => {
  for (const entry of outputs) {
    const target = entry.target.deref();
    if (target) apply(target, entry);
    else outputs.delete(entry);
  }
}, { flush: 'sync' });

export function setMediaVolume(media, volume, channel = 'master') {
  return register(media, volume, channel);
}

let runningSpeech;
export function speakAtMasterVolume(speech, utterance) {
  const volume = outputLevel();
  if (!volume) return;
  utterance.volume = volume;
  runningSpeech = { speech, utterance };
  const finished = () => {
    if (runningSpeech?.utterance === utterance) runningSpeech = undefined;
  };
  utterance.addEventListener('end', finished, { once: true });
  utterance.addEventListener('error', finished, { once: true });
  speech.speak(utterance);
}
watch(() => outputLevel(), volume => {
  if (!runningSpeech) return;
  if (!volume) {
    const { speech } = runningSpeech;
    runningSpeech = undefined;
    speech.cancel();
  } else {
    runningSpeech.utterance.volume = volume;
  }
}, { flush: 'sync' });

export function bindAudioGain(node, channel = 'master') {
  return register(node, 1, channel, true);
}

export function audioOutput(context, channel = 'master') {
  let channels = buses.get(context);
  if (!channels) {
    channels = new Map();
    buses.set(context, channels);
  }
  if (!channels.has(channel)) {
    const node = register(context.createGain(), 1, channel, true);
    node.connect(context.destination);
    channels.set(channel, node);
  }
  return channels.get(channel);
}
