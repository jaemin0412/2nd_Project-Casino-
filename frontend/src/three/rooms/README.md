# 게임별 3D 방 구조

기존 방 정의와 모델 설정을 기능별 파일로 옮겼습니다. 위치·회전·크기·배열 순서와 실제 실행 동작은 유지합니다.

## 진입 경로

rooms/index.js → 기존 *Room.js → 해당 게임 폴더의 room.js 순서로 연결됩니다.
기존 import와 export 이름은 계속 사용합니다. pockerRoom.js 철자도 호환을 위해 유지하며 구현은 poker/에 있습니다. 기본 방은 entrance-room입니다.

## 각 방의 실제 코드

| 파일 | 담당 내용 |
| --- | --- |
| room.js | 방 ID·테마·조명과 하위 모듈 조합 |
| models.js | 아래 모델 정의들을 기존 순서대로 조합하는 목록 |
| table.js | 테이블·테이블 위 칩 GLB의 원래 배치값 |
| dealer.js | 딜러 GLB의 원래 배치값 |
| machine.js | 슬롯머신 GLB의 원래 배치값 |
| furniture.js | 소파·의자·장식 등 나머지 가구 배치값 |
| staff.js | 직원·가드 등 NPC 배치값 |
| lighting.js | 샹들리에 GLB 배치값 (방의 실제 광원은 room.js) |
| movement.js | 스폰·시선·복귀·계단 전환 설정 |
| seats.js | 좌석 위치·시선·착석 반경 |
| interactions.js | 게임·이동·편의시설 상호작용 영역 |
| interior.js | 간판·카펫·바닥 등 Three.js 인테리어 생성 |
| portals.js | 문·출구 생성 |

기존 모델이 있는 기능에만 실제 모델 설정을 옮겼습니다. 로비 분수와 당구 모델은 lobby/fountain.js와 billiards.js, 계단·투명 보행 경사면은 stairs.js에 있습니다. VIP 바·스툴은 vipLounge/bar.js에 있습니다.

cards.js, lever.js, reels.js, wheel.js, ball.js, doors.js, stage.js 등에 남은 빈 모듈은 기존에 분리할 구현이 없던 확장 지점입니다. GLB 내부 메시·애니메이션을 자동으로 구현한 파일이 아닙니다.

## 공통 실행 코드

- three/common/modelLoader.js: 기존 모델 로딩 유지.
- three/common/roomHelpers.js: 기존 공통 인테리어 도구 유지.
- three/common/npcMotion.js: CasinoScene.vue에 있던 NPC 수집·호흡·시선 갱신을 그대로 추출.
- components/CasinoScene.vue: 방 전환·카메라·키보드·충돌·중력·보행 실행을 계속 담당하며 npcMotion을 호출.

새로운 애니메이션 믹서나 방 update/dispose 계약은 추가하지 않았습니다. 나중에 딜러 애니메이션을 추가할 때는 기존 NPC 회전·스케일 갱신과 충돌하지 않는지 검토해야 합니다.

## 바카라부터 작업하기

테이블은 baccarat/table.js, 딜러는 baccarat/dealer.js, 착석은 baccarat/seats.js, 상호작용은 baccarat/interactions.js에서 수정합니다. 모델 추가 시 해당 기능 파일에 정의하고 models.js의 원하는 순서에 명시적으로 연결합니다. GLB 파일명도 기존 값을 유지했습니다.

게임 화면·베팅·규칙 코드 위치는 ../../games/README.md를 참고하세요. 기존 *Room.js를 다시 큰 구현 파일로 만들지 않고 해당 폴더 안에서 작업합니다.
