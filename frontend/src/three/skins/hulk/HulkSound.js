import { audioOutput } from "../../../settings/audioMixer.js";
import { prepareHulkStep } from './HulkStepSound.js';

const SOUND_CONFIG = {
  step: { volume: 0.95, offset: 0, duration: 1.65 },
  transform: { volume: 0.72, offset: 0.36, duration: 3.1 },
  punch: { volume: 0.75, offset: 0.17, duration: 1.45 },
  shout: { volume: 0.7, offset: 0.46, duration: 3.65 },
  land: { volume: 0.78, offset: 0.06, duration: 2.6 },
};

// Planting frames measured from the baked left/right foot tracks.
const FOOT_CONTACTS = {
  walk: [0.05, 0.55],
  run: [0.30, 0.85],
  climb: [0.25, 0.75],
};

export class HulkSound {
  constructor() {
    this.buffers = new Map();
    this.playing = new Set();
    this.disposed = false;
  }

  async load() {
    try {
      this.context = new AudioContext();
      this.stepLimiter = this.context.createDynamicsCompressor();
      this.stepLimiter.threshold.value=-10;this.stepLimiter.knee.value=6;this.stepLimiter.ratio.value=5;
      this.stepLimiter.attack.value=.005;this.stepLimiter.release.value=.16;
      this.stepLimiter.connect(audioOutput(this.context, 'character'));
      await Promise.all(Object.keys(SOUND_CONFIG).map(async name => {
        const response = await fetch(`/audio/sfx/hulk-${name}.mp3`);
        if (!response.ok) throw new Error(`헐크 효과음 로드 실패: ${name}`);
        const buffer = await this.context.decodeAudioData(await response.arrayBuffer());
        const prepared = name === 'step' ? await prepareHulkStep(buffer) : buffer;
        if (!this.disposed) this.buffers.set(name, prepared);
      }));
    } catch (error) {
      if (!this.disposed) console.warn('헐크 효과음 준비 실패', error);
    }
  }

  unlock() {
    if (this.context?.state === 'suspended') this.context.resume().catch(() => {});
  }

  play(name) {
    const config = SOUND_CONFIG[name];
    const buffer = this.buffers.get(name);
    if (this.disposed || !config || !buffer || !this.context) return;
    this.unlock();
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    const duration = Math.min(config.duration, buffer.duration - config.offset);
    if (duration <= 0) return;
    const now = this.context.currentTime;
    source.buffer = buffer;
    source.connect(gain).connect(name === 'step' ? this.stepLimiter : audioOutput(this.context, 'character'));
    gain.gain.setValueAtTime(config.volume, now);
    gain.gain.setValueAtTime(config.volume, now + Math.max(0, duration - 0.025));
    gain.gain.linearRampToValueAtTime(0, now + duration);
    this.playing.add(source);
    source.onended = () => { this.playing.delete(source); source.disconnect(); gain.disconnect(); };
    source.start(now, config.offset, duration);
  }

  updateSteps(action, walking) {
    const name = action?.getClip().name;
    const contacts = FOOT_CONTACTS[name];
    if (!walking || !contacts) { this.resetSteps(); return; }
    const phase = action.time / action.getClip().duration;
    if (this.stepAction !== action) {
      this.stepAction = action;
      this.stepPhase = 0;
    }
    const previous = this.stepPhase;
    for (const contact of contacts) {
      const crossed = phase >= previous ? (contact > previous && contact <= phase)
        : (contact > previous || contact <= phase);
      if (crossed) this.play('step');
    }
    this.stepPhase = phase;
  }

  resetSteps() { this.stepAction = null; this.stepPhase = 0; }

  stopAll() {
    this.resetSteps();
    for (const source of this.playing) {
      try { source.stop(); } catch { /* Source already ended. */ }
    }
    this.playing.clear();
  }

  dispose() {
    this.disposed = true;
    this.stopAll();
    this.buffers.clear();
    this.stepLimiter?.disconnect();
    this.context?.close().catch(() => {});
  }
}
