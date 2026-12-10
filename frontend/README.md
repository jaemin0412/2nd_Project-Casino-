# Vue 3 + Vite

This template should help get you started developing with Vue 3 in Vite. The template uses Vue 3 `<script setup>` SFCs, check out the [script setup docs](https://v3.vuejs.org/api/sfc-script-setup.html#sfc-script-setup) to learn more.

Learn more about IDE Support for Vue in the [Vue Docs Scaling up Guide](https://vuejs.org/guide/scaling-up/tooling.html#ide-support).


## 팀원이 Git에서 받은 뒤 실행할 때

프로젝트 최상위가 아닌 **frontend 폴더**에서 실행합니다. 실행 중인 Vite는 먼저 Ctrl+C로 종료하세요.

```powershell
cd frontend
npm.cmd run dev
```

`node_modules`는 Git에 포함하지 않습니다. 손/얼굴 SDK가 없거나 버전이 다르면 npm.cmd run dev가 먼저 npm ci를 실행해 필요한 패키지를 설치합니다. 이미 준비된 환경에서는 재설치하지 않습니다. 최초 설치에는 인터넷 연결이 필요합니다.
`Failed to resolve import "@mediapipe/tasks-vision"`은 카메라 권한 문제가 아니라 의존성 미설치 오류입니다.
`npm.cmd run dev`가 누락을 확인하면 자동 설치합니다. 기존 Vite는 Ctrl+C로 먼저 종료한 뒤 실행하세요.

카메라 SDK는 1.3.0으로 고정하며, 손/얼굴 모델과 같은 버전의 WASM은 public/baccarat/mediapipe에 포함합니다.
이 폴더와 package.json, package-lock.json, worker 파일을 함께 받아야 합니다.
`npm.cmd run check:camera`로 준비 상태를 검사할 수 있고, dev/build 시작 시에도 자동 검사합니다.
별도로 최신 SDK를 무작정 설치하면 저장된 WASM과 버전이 달라질 수 있으므로 lock 파일 기준으로 설치합니다.

바카라 입장 시 얼굴/손 인식이 자동 시작됩니다. 최초 카메라 권한은 브라우저에서 허용해야 하며 게임 안에서 중지할 수 있습니다.
실제 웹캠은 자신의 localhost 또는 HTTPS에서 사용합니다. 다른 PC의 HTTP IP 주소 접속은 브라우저가 웹캠을 차단할 수 있습니다.
