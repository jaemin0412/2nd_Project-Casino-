import { FilesetResolver, FaceLandmarker } from '@mediapipe/tasks-vision';
let face;
self.onmessage=async({data})=>{
  try{
    if(data.type==='init'){
      const files=await FilesetResolver.forVisionTasks(data.wasmUrl,true);
      face=await FaceLandmarker.createFromOptions(files,{runningMode:'VIDEO',numFaces:1,minFaceDetectionConfidence:.5,minFacePresenceConfidence:.5,minTrackingConfidence:.5,outputFaceBlendshapes:false,baseOptions:{modelAssetPath:data.modelUrl,delegate:'CPU'}});
      self.postMessage({type:'ready',faceReady:true});
    }else if(data.type==='frame'){
      try{const start=performance.now(),result=face.detectForVideo(data.bitmap,data.timestamp);self.postMessage({type:'result',face:result.faceLandmarks[0]||null,faceSampled:true,latency:performance.now()-start,timestamp:data.timestamp});}finally{data.bitmap.close();}
    }
  }catch(e){self.postMessage({type:'error',message:e.message||String(e)});}
};
