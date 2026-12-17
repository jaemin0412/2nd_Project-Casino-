import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
let hand,
  lastWrist = null,
  lastRight = -Infinity;
self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'init') {
      const files = await FilesetResolver.forVisionTasks(data.wasmUrl, true);
      hand = await HandLandmarker.createFromOptions(files, {
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.45,
        minHandPresenceConfidence: 0.45,
        minTrackingConfidence: 0.45,
        baseOptions: { modelAssetPath: data.modelUrl, delegate: 'CPU' },
      });
      self.postMessage({ type: 'ready', delegate: 'CPU' });
    } else if (data.type === 'frame') {
      try {
        const start = performance.now();
        let result;
        if (data.trackHands !== false) {
          const r = hand.detectForVideo(data.bitmap, data.timestamp),
            labels = r.handedness ?? r.handednesses ?? [];
          const desired = data.swapHand ? 'Left' : 'Right';
          let index = labels.findIndex((h) => h[0]?.categoryName === desired);
          if (index < 0 && data.acceptEitherHand && r.landmarks.length) index = 0;
          if (index >= 0) {
            lastWrist = r.landmarks[index][0];
            lastRight = data.timestamp;
          }
          // Keep the same physical hand through a short uncertain label fluctuation.
          else if (lastWrist && data.timestamp - lastRight < 350) {
            index = r.landmarks.findIndex(
              (p, i) =>
                labels[i][0].score < 0.8 &&
                Math.hypot(p[0].x - lastWrist.x, p[0].y - lastWrist.y) < 0.13,
            );
          }
          result = {
            points: index >= 0 ? r.landmarks[index] : null,
            world: index >= 0 ? r.worldLandmarks[index] : null,
            confidence: index >= 0 ? labels[index][0].score : 0,
            wrongHand: index < 0 && labels.length > 0,
          };
        }
        self.postMessage({
          type: 'result',
          ...result,
          aspect: data.bitmap.width / data.bitmap.height,
          latency: performance.now() - start,
          timestamp: data.timestamp,
        });
      } finally {
        data.bitmap.close();
      }
    }
  } catch (e) {
    self.postMessage({ type: 'error', message: e.message || String(e) });
  }
};
