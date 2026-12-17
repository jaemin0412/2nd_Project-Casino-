export class HandCamera {
  constructor(video, { onState, onResult, onError, preferGPU, handsOnly = false }) {
    Object.assign(this, { video, onState, onResult, onError, preferGPU, handsOnly });
    this.serial = 0;
  }
  async start() {
    this.stop();
    const id = this.serial;
    this.onState('permission');
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw new Error('카메라는 localhost 또는 HTTPS에서 사용할 수 있습니다.');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 30, max: 30 },
          facingMode: 'user',
        },
        audio: false,
      });
      if (id !== this.serial) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.stream = stream;
      this.video.srcObject = stream;
      await this.video.play();
      if (id !== this.serial) return;
      stream.getVideoTracks()[0].onended = () => {
        if (id === this.serial) this.fail(new Error('카메라 연결이 끊겼습니다.'));
      };
      this.onState('loading');
      this.worker = new Worker(new URL('./hand.worker.js', import.meta.url), { type: 'module' });
      await new Promise((resolve, reject) => {
        this.rejectInit = reject;
        this.timer = setTimeout(
          () => reject(new Error('손 인식 준비 시간이 초과됐습니다. 다시 연결해주세요.')),
          45000,
        );
        this.worker.onmessage = ({ data }) => {
          if (id !== this.serial) return;
          if (data.type === 'ready') {
            clearTimeout(this.timer);
            this.rejectInit = null;
            this.faceReady = data.faceReady;
            this.faceError = data.faceError;
            resolve();
          } else if (data.type === 'error') reject(new Error(data.message));
        };
        this.worker.onerror = (e) =>
          reject(new Error(e.message || '손 인식 모델을 불러오지 못했습니다.'));
        this.worker.postMessage({
          type: 'init',
          wasmUrl: new URL('/baccarat/mediapipe/wasm/', location.href).href,
          modelUrl: new URL('/baccarat/mediapipe/hand_landmarker.task', location.href).href,
          faceModelUrl: new URL('/baccarat/mediapipe/face_landmarker.task', location.href).href,
          preferGPU: false,
        });
      });
      if (id !== this.serial) return;
      if (!this.handsOnly) await this.startHeadWorker(id);
      if (id !== this.serial) return;
      this.onState('on');
      this.handsSinceHead = 0;
      this.lastHeadTime = 0;
      this.lastVideo = -1;
      this.lastTime = 0;
      this.resultTimes = [];
      this.worker.onmessage = ({ data }) => {
        if (id !== this.serial) return;
        this.busy = false;
        if (data.type === 'error') {
          this.fail(new Error(data.message));
          return;
        }
        this.handsSinceHead = (this.handsSinceHead || 0) + 1;
        this.hasHand = !!data.points;
        this.inferenceMs = data.latency || 0;
        this.resultTimes.push(performance.now());
        this.resultTimes = this.resultTimes.filter((t) => performance.now() - t < 1500);
        const n = this.resultTimes.length;
        this.onResult({
          ...data,
          inputFps: n > 1 ? ((n - 1) * 1000) / (this.resultTimes[n - 1] - this.resultTimes[0]) : 0,
        });
      };
      this.worker.onerror = (e) => {
        if (id === this.serial) this.fail(new Error(e.message || '손 인식 오류'));
      };
      const tick = () => {
        if (id !== this.serial) return;
        this.raf = requestAnimationFrame(tick);
        const now = performance.now();
        if (
          !document.hidden &&
          this.video.readyState >= 2 &&
          this.headWorker &&
          this.faceReady &&
          !this.headBusy &&
          !this.busy &&
          (this.paused || this.handsSinceHead >= 1) &&
          now - (this.lastHeadTime || 0) >
            (this.paused ? 75 : Math.max(85, (this.inferenceMs || 35) * 2.5)) &&
          this.trackHead !== false
        ) {
          this.headBusy = true;
          this.handsSinceHead = 0;
          this.lastHeadTime = now;
          createImageBitmap(this.video, {
            resizeWidth: 256,
            resizeHeight: Math.round((256 * this.video.videoHeight) / this.video.videoWidth),
            resizeQuality: 'low',
          })
            .then((bitmap) => {
              if (id !== this.serial) {
                bitmap.close();
                return;
              }
              this.headWorker.postMessage({ type: 'frame', bitmap, timestamp: now }, [bitmap]);
            })
            .catch(() => {
              this.headBusy = false;
            });
        }
        if (
          this.paused ||
          document.hidden ||
          this.busy ||
          this.headBusy ||
          now - this.lastTime < Math.max(50, Math.min(100, (this.inferenceMs || 30) * 1.05)) ||
          this.video.readyState < 2 ||
          this.video.currentTime === this.lastVideo
        )
          return;
        this.busy = true;
        this.lastTime = now;
        this.lastVideo = this.video.currentTime;
        const width = this.inferenceMs > 65 ? 288 : 352,
          height = Math.round((width * this.video.videoHeight) / this.video.videoWidth);
        createImageBitmap(this.video, {
          resizeWidth: width,
          resizeHeight: height,
          resizeQuality: 'low',
        })
          .then((bitmap) => {
            if (id !== this.serial) {
              bitmap.close();
              return;
            }
            this.worker.postMessage(
              {
                type: 'frame',
                bitmap,
                timestamp: now,
                trackHands: !this.paused,
                trackHead: this.trackHead !== false,
                swapHand: !!this.swapHand,
                acceptEitherHand: !!this.acceptEitherHand,
              },
              [bitmap],
            );
          })
          .catch((e) => {
            if (id === this.serial) this.fail(e);
          });
      };
      tick();
    } catch (e) {
      if (id === this.serial) this.fail(e);
    }
  }
  async startHeadWorker(id) {
    this.faceReady = false;
    this.faceError = '';
    this.headBusy = false;
    this.headWorker = new Worker(new URL('./head.worker.js', import.meta.url), { type: 'module' });
    try {
      await new Promise((resolve, reject) => {
        this.rejectHeadInit = reject;
        this.headTimer = setTimeout(() => reject(new Error('얼굴 모델 준비 시간 초과')), 30000);
        this.headWorker.onmessage = ({ data }) => {
          if (id !== this.serial) return;
          if (data.type === 'ready') resolve();
          else if (data.type === 'error') reject(new Error(data.message));
        };
        this.headWorker.onerror = (e) => reject(new Error(e.message || '얼굴 모델 오류'));
        this.headWorker.postMessage({
          type: 'init',
          wasmUrl: new URL('/baccarat/mediapipe/wasm/', location.href).href,
          modelUrl: new URL('/baccarat/mediapipe/face_landmarker.task', location.href).href,
        });
      });
      if (id !== this.serial) return;
      this.faceReady = true;
      this.headWorker.onmessage = ({ data }) => {
        if (id !== this.serial) return;
        this.headBusy = false;
        if (data.type === 'error') {
          this.faceReady = false;
          this.faceError = data.message;
          this.headWorker?.terminate();
          this.headWorker = null;
          this.onResult({ face: null, faceSampled: true, timestamp: performance.now() });
          return;
        }
        this.onResult(data);
      };
      this.headWorker.onerror = () => {
        this.faceReady = false;
        this.headBusy = false;
        this.headWorker?.terminate();
        this.headWorker = null;
      };
    } catch (e) {
      this.faceError = e.message;
      this.headWorker?.terminate();
      this.headWorker = null;
    } finally {
      clearTimeout(this.headTimer);
      this.rejectHeadInit = null;
    }
  }

  fail(e) {
    const names = {
      NotAllowedError: '카메라 권한이 차단됐습니다. 주소창에서 허용해주세요.',
      NotFoundError: '웹캠을 찾지 못했습니다. 마우스로 먼저 조작할 수 있습니다.',
      NotReadableError: '다른 앱이 카메라를 사용 중일 수 있습니다.',
    };
    this.stop();
    this.onError(names[e.name] || e.message);
    this.onState('error');
  }
  stop() {
    this.serial++;
    clearTimeout(this.headTimer);
    this.rejectHeadInit?.(new Error('시작 취소'));
    this.rejectHeadInit = null;
    this.headWorker?.terminate();
    this.headWorker = null;
    this.faceReady = false;
    this.headBusy = false;
    cancelAnimationFrame(this.raf);
    clearTimeout(this.timer);
    this.rejectInit?.(new Error('시작 취소'));
    this.rejectInit = null;
    this.worker?.terminate();
    this.worker = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video.srcObject = null;
    this.busy = false;
    this.onState('off');
  }
}
