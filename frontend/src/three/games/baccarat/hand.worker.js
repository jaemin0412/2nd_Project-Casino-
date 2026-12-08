import {FilesetResolver,HandLandmarker} from '@mediapipe/tasks-vision';
const rightHandIndex=labels=>labels.findIndex(h=>h[0]?.categoryName==='Right');
let model;
self.onmessage=async({data})=>{
 try{
  if(data.type==='init'){
   const files=await FilesetResolver.forVisionTasks(data.wasmUrl,true);
   const options={runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.55,minHandPresenceConfidence:.55,minTrackingConfidence:.55};let delegate='GPU';
   try{if(data.preferGPU===false)throw new Error('Software graphics: use CPU inference');model=await HandLandmarker.createFromOptions(files,{...options,baseOptions:{modelAssetPath:data.modelUrl,delegate}});}
   catch{delegate='CPU';model=await HandLandmarker.createFromOptions(files,{...options,baseOptions:{modelAssetPath:data.modelUrl,delegate}});}
   self.postMessage({type:'ready',delegate});
  }else if(data.type==='frame'){
   try{
    const start=performance.now();const result=model.detectForVideo(data.bitmap,data.timestamp);
    const labels=result.handedness??result.handednesses??[];
    // Frames are unmirrored. The display alone is mirrored in CSS.
    const index=rightHandIndex(labels);
    self.postMessage({type:'result',points:index>=0?result.landmarks[index]:null,world:index>=0?result.worldLandmarks[index]:null,confidence:index>=0?labels[index][0].score:0,wrongHand:index<0&&labels.length>0,latency:performance.now()-start,timestamp:data.timestamp});
   }finally{data.bitmap.close();}
  }
 }catch(e){self.postMessage({type:'error',message:e.message||String(e)});}
};
