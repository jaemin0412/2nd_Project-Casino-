import { gameSfx } from '../../../../utils/gameSfx.js';
import { sound } from '../../../../utils/sound.js';
import { roomMusicVolume } from '../../../../composables/useRoomMusic.js';

export class SeotdaAudio {
  constructor() {
    this.enabled = true;
    this.step = 0;
    this.track = null;
    this.context = null;
  }
  unlock() {
    if (!this.enabled) return;
    try {
      if (!this.context) {
        const Context = window.AudioContext || window.webkitAudioContext;
        this.context = new Context();
      }
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
      if (!this.track) this.track = setInterval(() => this.music(), 410);
    } catch {}
  }
  tone(freq, length, volume, type = 'sine', delay = 0, endFreq = freq) {
    const c = this.context;
    if (!this.enabled || sound.isMuted() || !c || c.state !== 'running') return;
    const oscillator = c.createOscillator(), gain = c.createGain();
    const now = c.currentTime + delay;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(10, endFreq), now + length);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(.001, volume), now + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, now + length);
    oscillator.connect(gain).connect(c.destination);
    oscillator.start(now); oscillator.stop(now + length);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
  music() {
    if (!this.enabled || sound.isMuted()) return;
    const melody = [196, 293.66, 261.63, 329.63, 293.66, 196, 220, 174.61, 196, 261.63, 293.66, 220];
    const note = melody[this.step % melody.length];
    const gain = Math.max(0, Math.min(1, roomMusicVolume.value / 100));
    if (gain === 0) return;
    this.tone(note, .36, .045 * gain, 'triangle', 0, note * .99);
    this.tone(note * 2, .14, .016 * gain, 'sine');
    if (this.step % 4 === 0) this.tone(80, .25, .07 * gain, 'sine', 0, 38);
    this.step++;
  }
  deal() { if (this.enabled && !sound.isMuted()) gameSfx.deal(1); }
  action(type, amount, tier) {
    if (!this.enabled || sound.isMuted()) return;
    if (type !== 'ANTE') gameSfx.action(type);
    if (amount <= 0) return;
    if (tier === 'notes') {
      this.tone(490, .09, .024, 'triangle', .15, 145);
      this.tone(320, .06, .018, 'triangle', .23, 120);
    } else if (tier.endsWith('bar')) {
      this.tone(115, .30, .09, 'sine', .15, 42);
      this.tone(430, .17, .022, 'triangle', .15, 220);
    } else {
      this.tone(1200, .095, .035, 'triangle', .15, 750);
      this.tone(1770, .12, .022, 'sine', .19, 1280);
    }
  }
  tick() { this.tone(800, .07, .06, 'triangle'); }
  result() { if (this.enabled && !sound.isMuted()) gameSfx.potCollect(); }
  setEnabled(value) {
    this.enabled = value;
    if (value) this.unlock();
    else { clearInterval(this.track); this.track = null; }
  }
  dispose() {
    this.enabled = false;
    clearInterval(this.track);
    this.track = null;
    this.context?.close().catch(() => {});
  }
}
