export class HandCamera {
 constructor(video,{onState,onResult,onError,preferGPU}){Object.assign(this,{video,onState,onResult,onError,preferGPU});this.serial=0;}
 async start(){
  this.stop();const id=this.serial;this.onState('permission');
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw new Error('카메라는 localhost 또는 HTTPS에서 사용할 수 있습니다.');
   const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:480},height:{ideal:360},frameRate:{ideal:30,max:30},facingMode:'user'},audio:false});
   if(id!==this.serial){stream.getTracks().forEach(t=>t.stop());return;}
   this.stream=stream;this.video.srcObject=stream;await this.video.play();if(id!==this.serial)return;
   stream.getVideoTracks()[0].onended=()=>{if(id===this.serial)this.fail(new Error('카메라 연결이 끊겼습니다.'));};
   this.onState('loading');this.worker=new Worker(new URL('./hand.worker.js',import.meta.url),{type:'module'});
   await new Promise((resolve,reject)=>{
    this.rejectInit=reject;this.timer=setTimeout(()=>reject(new Error('손 인식 준비 시간이 초과됐습니다. 다시 연결해주세요.')),45000);
    this.worker.onmessage=({data})=>{if(id!==this.serial)return;if(data.type==='ready'){clearTimeout(this.timer);this.rejectInit=null;resolve();}else if(data.type==='error')reject(new Error(data.message));};
    this.worker.onerror=e=>reject(new Error(e.message||'손 인식 모델을 불러오지 못했습니다.'));
    this.worker.postMessage({type:'init',wasmUrl:new URL('/baccarat/mediapipe/wasm/',location.href).href,modelUrl:new URL('/baccarat/mediapipe/hand_landmarker.task',location.href).href,preferGPU:this.preferGPU?.()!==false});
   });
   if(id!==this.serial)return;this.onState('on');this.lastVideo=-1;this.lastTime=0;this.resultTimes=[];
   this.worker.onmessage=({data})=>{if(id!==this.serial)return;this.busy=false;if(data.type==='error'){this.fail(new Error(data.message));return;}this.inferenceMs=data.latency||0;this.resultTimes.push(performance.now());this.resultTimes=this.resultTimes.filter(t=>performance.now()-t<1500);const n=this.resultTimes.length;this.onResult({...data,inputFps:n>1?(n-1)*1000/(this.resultTimes[n-1]-this.resultTimes[0]):0});};
   this.worker.onerror=e=>{if(id===this.serial)this.fail(new Error(e.message||'손 인식 오류'));};
   const tick=()=>{
    if(id!==this.serial)return;this.raf=requestAnimationFrame(tick);const now=performance.now();
    if(this.paused||document.hidden||this.busy||now-this.lastTime<Math.max(28,Math.min(65,(this.inferenceMs||20)*1.02))||this.video.readyState<2||this.video.currentTime===this.lastVideo)return;
    this.busy=true;this.lastTime=now;this.lastVideo=this.video.currentTime;
    const width=this.inferenceMs>40?320:384,height=Math.round(width*this.video.videoHeight/this.video.videoWidth);
    createImageBitmap(this.video,{resizeWidth:width,resizeHeight:height,resizeQuality:'low'}).then(bitmap=>{if(id!==this.serial){bitmap.close();return;}this.worker.postMessage({type:'frame',bitmap,timestamp:now},[bitmap]);}).catch(e=>{if(id===this.serial)this.fail(e);});
   };tick();
  }catch(e){if(id===this.serial)this.fail(e);}
 }
 fail(e){const names={NotAllowedError:'카메라 권한이 차단됐습니다. 주소창에서 허용해주세요.',NotFoundError:'웹캠을 찾지 못했습니다. 마우스로 먼저 조작할 수 있습니다.',NotReadableError:'다른 앱이 카메라를 사용 중일 수 있습니다.'};this.stop();this.onError(names[e.name]||e.message);this.onState('error');}
 stop(){this.serial++;cancelAnimationFrame(this.raf);clearTimeout(this.timer);this.rejectInit?.(new Error('시작 취소'));this.rejectInit=null;this.worker?.terminate();this.worker=null;this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;this.video.srcObject=null;this.busy=false;this.onState('off');}
}
