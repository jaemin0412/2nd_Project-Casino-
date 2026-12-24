import { audioOutput } from "../../../settings/audioMixer.js";
const INNER_RADIUS = 2.2;
const OUTER_RADIUS = 6;

export function createFountainSound() {
  let context, gain, stream;
  let distance = Infinity;
  let volume = 0;

  function activate() {
    if (distance >= OUTER_RADIUS) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!context) {
      context = new Audio();
      const buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
      const samples = buffer.getChannelData(0);
      let flow = 0;
      for (let i = 0; i < samples.length; i++) {
        const noise = Math.random() * 2 - 1;
        flow = .95 * flow + .05 * noise;
        const swell = .8 + .13 * Math.sin(7 * Math.PI * i / samples.length) ** 2;
        samples[i] = (flow * 1.8 + noise * .12) * swell;
      }
      samples[0] = samples[samples.length - 1] = 0;
      stream = context.createBufferSource();
      stream.buffer = buffer;
      stream.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = .54;
      gain = context.createGain();
      gain.gain.value = 0;
      stream.connect(filter).connect(gain).connect(audioOutput(context));
      stream.start();
    }
    if (context.state === 'suspended') void context.resume().catch(() => {});
  }

  document.addEventListener('pointerdown', activate);
  document.addEventListener('keydown', activate);
  return {
    update(nextDistance, dt) {
      distance = nextDistance;
      if (!context && distance < OUTER_RADIUS) activate();
      if (!gain) return;
      const proximity = Math.max(0, Math.min(1, (OUTER_RADIUS - distance) / (OUTER_RADIUS - INNER_RADIUS)));
      const target = document.hidden ? 0 : proximity ** 2 * .28;
      volume += (target - volume) * (1 - Math.exp(-dt * 10));
      gain.gain.value = volume < .001 ? 0 : volume;
    },
    dispose() {
      document.removeEventListener('pointerdown', activate);
      document.removeEventListener('keydown', activate);
      stream?.stop();
      void context?.close().catch(() => {});
    },
  };
}
