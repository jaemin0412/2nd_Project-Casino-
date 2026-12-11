import { FilesetResolver, FaceLandmarker } from '@mediapipe/tasks-vision';
let face;
self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'init') {
      const files = await FilesetResolver.forVisionTasks(data.wasmUrl, true);
      face = await FaceLandmarker.createFromOptions(files, {
        runningMode: 'VIDEO',
        numFaces: 1,
        minFaceDetectionConfidence: 0.65,
        minFacePresenceConfidence: 0.65,
        minTrackingConfidence: 0.7,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: true,
        baseOptions: { modelAssetPath: data.modelUrl, delegate: 'CPU' },
      });
      self.postMessage({ type: 'ready', faceReady: true });
    } else if (data.type === 'frame') {
      try {
        const start = performance.now(),
          result = face.detectForVideo(data.bitmap, data.timestamp);
        const m = result.facialTransformationMatrixes?.[0]?.data;
        const headPose =
          m?.length === 16
            ? { yaw: Math.atan2(m[8], m[10]), pitch: Math.atan2(m[9], Math.hypot(m[8], m[10])) }
            : null;
        self.postMessage({
          type: 'result',
          headPose,
          face: result.faceLandmarks[0] || null,
          faceSampled: true,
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
