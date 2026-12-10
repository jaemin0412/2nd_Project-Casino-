import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const expected='1.3.0';
function fail(message){
  console.error('\n[카메라 실행 준비 오류] '+message);
  console.error('실행 중인 Vite를 Ctrl+C로 종료한 뒤 frontend 폴더에서 실행하세요:');
  console.error('  npm.cmd ci\n  npm.cmd run dev\n');
  process.exitCode=1;
}
const sdk=path.join(root,'node_modules/@mediapipe/tasks-vision');
try{
  const installed=JSON.parse(fs.readFileSync(path.join(sdk,'package.json'),'utf8'));
  if(installed.version!==expected)fail('@mediapipe/tasks-vision 버전이 '+installed.version+'입니다. 필요한 버전: '+expected);
  else{
    const runtime=path.join(root,'public/baccarat/mediapipe');
    const required=['hand_landmarker.task','face_landmarker.task',...fs.readdirSync(path.join(sdk,'wasm')).filter(n=>n.endsWith('.wasm')||n.endsWith('.js')).map(n=>'wasm/'+n)];
    const missing=required.filter(n=>!fs.existsSync(path.join(runtime,n)));
    if(missing.length){console.error('[카메라 모델 파일 누락] '+missing.join(', '));console.error('최신 package.json, package-lock.json, public/baccarat/mediapipe 폴더를 Git에서 함께 받아주세요.');process.exitCode=1;}
    else{
      const bad=required.filter(n=>n.startsWith('wasm/')).filter(n=>{
        const actual=fs.readFileSync(path.join(runtime,n)),source=fs.readFileSync(path.join(sdk,n));
        // Git may check out JavaScript as CRLF on Windows; this is not a version mismatch.
        return n.endsWith('.js')?actual.toString().replaceAll('\r\n','\n')!==source.toString().replaceAll('\r\n','\n'):!actual.equals(source);
      });
      if(bad.length){console.error('[카메라 WASM 버전 불일치] '+bad.join(', '));console.error('SDK 1.3.0과 일치하는 public/baccarat/mediapipe/wasm 파일을 최신 Git에서 받아주세요.');process.exitCode=1;}
      else console.log('[camera] MediaPipe '+expected+' · 손/얼굴 모델과 WASM 준비 완료');
    }
  }
}catch(error){
  if(error.code==='ENOENT')fail('@mediapipe/tasks-vision 또는 해당 실행 파일이 없습니다. Git 받은 뒤 npm 설치가 필요합니다.');
  else fail(error.message);
}
