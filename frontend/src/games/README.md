# 게임 코드 작업 안내

기존 기능을 방 배치·화면·상태 처리·규칙의 역할별로 나눴습니다. 같은 게임 이름의 폴더를 각 역할 아래에 두어 Vue 화면과 Three.js 배치, 서버 정산이 섞이지 않게 했습니다.

## 바카라 작업 경로

| 작업 | 경로 (frontend/src 기준) |
| --- | --- |
| 방 조합·테마·광원 | three/rooms/baccarat/room.js |
| 테이블·칩 모델 | three/rooms/baccarat/table.js |
| 딜러 모델 | three/rooms/baccarat/dealer.js |
| 가구·직원·샹들리에 | three/rooms/baccarat/furniture.js, staff.js, lighting.js |
| 모델 생성 순서 | three/rooms/baccarat/models.js |
| 좌석·이동·상호작용 | three/rooms/baccarat/seats.js, movement.js, interactions.js |
| 카드·점수 결과 화면 | components/games/baccarat/BaccaratStage.vue |
| 플레이어·타이·뱅커 베팅 화면 | components/games/baccarat/BaccaratBetting.vue |
| 로드맵 화면 | components/games/baccarat/BaccaratRoadmap.vue |
| 카드 결과 상태 | composables/games/baccarat/useBaccaratStage.js |
| 로드맵 데이터 계산 | composables/games/baccarat/useBaccaratRoadmap.js |
| 결과 문구 | games/baccarat/formatResult.js |

서버 바카라 규칙·배당은 backend/src/main/java/com/project/casino/service/game/baccarat/BaccaratRules.java에 있습니다. 기존 GameEngine이 이 클래스를 호출합니다.

## 다른 게임

- 룰렛: three/rooms/roulette, components/games/roulette, composables/games/roulette, games/roulette, 서버 game/roulette.
- 슬롯: three/rooms/slot, components/games/slot, composables/games/slot, games/slot, 서버 game/slot.
- 블랙잭: three/rooms/blackjack, components/games/blackjack, composables/games/blackjack, games/blackjack/rules.js.
- 포커: three/rooms/poker, components/games/poker, composables/games/poker, games/poker/rules.js.

블랙잭과 포커는 기존 로컬 진행·settle 이벤트 흐름을 유지했습니다. 서버 게임으로 전환하거나 정산 계약을 바꾸지 않았습니다.

## 공통 파일

| 폴더·파일 | 역할 |
| --- | --- |
| three/common | 모델 로딩·인테리어 도구·NPC 공통 갱신 |
| games/common/cards.js | 기존 서버 카드 문자열 표시 변환 |
| games/common/deck.js | 블랙잭·포커 공용 덱 생성·셔플 |
| games/common/chips.js | 동일하게 쓰던 칩 값·색과 표시 도구 |
| games/common/formatGameResult.js | 공통 승패·배당 문구와 게임별 결과 문구 연결 |
| composables/common/useGameSession.js | 방 조회·입장·베팅 API·퇴장·잔액 동기화 |
| composables/common/useTableBetting.js | 베팅액·키보드·사운드·팝업 상태와 이벤트 |
| composables/common/useCardTableSession.js | 카드게임 공용 라운드·베팅·settle 콜백 흐름 |
| components/games/common/*.css | 기존 화면 CSS 원문 |
| 서버 game/common | 기존 난수원과 공용 카드 추첨 |

## 기존 호출부 유지

GameStageOverlay.vue, TablePlayHud.vue, CardTableOverlay.vue는 기존 props·emits를 유지한 연결 컴포넌트입니다. LobbyView.vue는 기존 UI와 연결을 유지하며 게임 세션 함수를 공통 composable에서 받습니다. GameEngine의 public 메서드·결과 DTO도 유지합니다.

게임 단계 상태는 연결 컴포넌트가 소유합니다. 게임별 화면이 바뀌어도 기존 watcher·타이머 수명을 유지하며, 카드게임은 같은 ref를 공유합니다. state 객체의 ref를 일반 값으로 덮어쓰거나 복사하면 반응성이 끊길 수 있습니다. 공통 CSS는 시각적 동등성을 위해 원문을 유지했으므로 게임별 스타일을 분리할 때 전체 선택자 영향도 함께 확인하세요.

GameRandom은 기존 SecureRandom을 함께 사용합니다. 검증용 고정 난수는 저장소 코드에 적용하지 않았습니다. Java 파일은 기존 MS949 인코딩을 보존했습니다.

## 팀 작업 범위

담당 게임의 파일에서 먼저 작업하세요. common, CasinoScene.vue, LobbyView.vue, GameEngine 및 기존 연결 컴포넌트를 바꾸면 다른 게임에도 영향을 줄 수 있으므로 팀에 공유하세요. DB·API·실시간 서버·GLB 원본은 이번 작업에서 수정하지 않았습니다.
