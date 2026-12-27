const SPEECH_HOLD_MS = 300;
const SAMPLE_INTERVAL_MS = 50;

export function createVoiceAudio(onResume) {
  let context;
  let meter;
  const listeners = new Map();

  function audioContext() {
    if (context) return context;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const current = new AudioContext();
    context = current;
    current.onstatechange = () => onResume(current.state === 'running');
    return current;
  }

  function remove(id) {
    const listener = listeners.get(id);
    if (!listener) return;
    listener.source.disconnect();
    listener.gain.disconnect();
    listener.media.pause();
    listener.media.srcObject = null;
    listeners.delete(id);
  }

  function stopMeter() {
    if (!meter) return;
    clearInterval(meter.timer);
    meter.source.disconnect();
    meter = undefined;
  }

  return {
    async resume() {
      const current = audioContext();
      for (const { media } of listeners.values()) {
        if (media.paused) void media.play().catch(() => {});
      }
      await current.resume();
      if (current === context) onResume(current.state === 'running');
    },
    add(id, track, volume) {
      remove(id);
      const current = audioContext();
      const stream = new MediaStream([track]);
      // Chromium에서도 원격 트랙이 Web Audio에 전달되도록 음소거한 오디오 요소에 연결합니다.
      const media = new Audio();
      media.muted = true;
      media.srcObject = stream;
      void media.play().catch(() => {});
      const source = current.createMediaStreamSource(stream);
      const gain = current.createGain();
      gain.gain.value = volume / 100;
      // 상대마다 별도의 GainNode를 사용해 내 스피커로 나가는 음량만 조절합니다.
      source.connect(gain).connect(current.destination);
      listeners.set(id, { source, gain, media });
    },
    setVolume(id, volume) {
      const gain = listeners.get(id)?.gain;
      if (gain) gain.gain.setTargetAtTime(volume / 100, context.currentTime, 0.012);
    },
    remove,
    monitor(track, onSpeaking) {
      stopMeter();
      const current = audioContext();
      const source = current.createMediaStreamSource(new MediaStream([track]));
      const analyser = current.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      let floor = 0.006;
      let lastVoice = -Infinity;
      let speaking = false;
      const timer = setInterval(() => {
        if (current.state !== 'running') return;
        analyser.getFloatTimeDomainData(samples);
        const rms = Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
        // 조용할 때만 소음 바닥을 추적하고, 말한 뒤 300ms 동안 표시를 유지합니다.
        const threshold = Math.max(speaking ? 0.014 : 0.023, floor * (speaking ? 2 : 3));
        const now = performance.now();
        if (rms >= threshold) lastVoice = now;
        else if (!speaking) floor = floor * 0.96 + rms * 0.04;
        const active = now - lastVoice < SPEECH_HOLD_MS;
        if (active !== speaking) onSpeaking(speaking = active);
      }, SAMPLE_INTERVAL_MS);
      meter = { source, timer };
    },
    stopMeter,
    close() {
      stopMeter();
      for (const id of listeners.keys()) remove(id);
      if (!context) return;
      context.onstatechange = null;
      context.close().catch(() => {});
      context = undefined;
      onResume(false);
    },
  };
}
