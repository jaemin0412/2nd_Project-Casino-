import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const sdk=path.join(root,'node_modules/@mediapipe/tasks-vision');
let needsInstall=true;
try{
 const installed=JSON.parse(fs.readFileSync(path.join(sdk,'package.json'),'utf8'));
 needsInstall=installed.version!=='1.3.0'||!fs.existsSync(path.join(sdk,'vision_bundle.mjs'));
}catch{}
if(needsInstall){
 console.log('[camera] 손·얼굴 인식 패키지를 준비합니다. 최초 실행 또는 의존성 변경 후 한 번 설치합니다.');
 const cli=process.env.npm_execpath;
 if(!cli||!fs.existsSync(cli)){console.error('frontend 폴더에서 npm.cmd run dev로 실행해주세요.');process.exit(1);}
 // Invoke npm's CLI with Node; no Windows shell quoting or recursive predev hook.
 const installed=spawnSync(process.execPath,[cli,'ci'],{cwd:root,stdio:'inherit'});
 if(installed.error){console.error('패키지를 자동 설치하지 못했습니다: '+installed.error.message);process.exit(1);}
 if(installed.status!==0){console.error('의존성 설치에 실패했습니다. 네트워크 연결과 npm 오류를 확인해주세요.');process.exit(installed.status||1);}
}
const check=spawnSync(process.execPath,[path.join(root,'scripts/check-vision-runtime.mjs')],{cwd:root,stdio:'inherit'});
if(check.error){console.error(check.error.message);process.exit(1);}process.exit(check.status||0);
