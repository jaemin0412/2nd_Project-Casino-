import { vipLoungeFurnitureModels } from './furniture.js';
import { vipLoungeBilliardsModels } from './billiards.js';
import { vipLoungeStaffModels } from './staff.js';
import { vipLoungeLightingModels } from './lighting.js';

export const vipLoungeModels = [
  // 1. 중앙 듀얼 라운지 소파 & 샴페인 버킷
  vipLoungeFurnitureModels.item1,
  vipLoungeFurnitureModels.loungeSofaEast,
  vipLoungeFurnitureModels.item12,
  vipLoungeFurnitureModels.champagneBucket2,

  // 2. 좌측 확장 공연장 존 (카리나 가수, 피아노 연주자, 밴드 세션, 코러스 4명)
  vipLoungeFurnitureModels.item2,
  vipLoungeFurnitureModels.item9,
  vipLoungeFurnitureModels.stageNeon,
  vipLoungeFurnitureModels.stageSideSofa1,
  vipLoungeFurnitureModels.stageSideSofa2,
  vipLoungeFurnitureModels.stageChampagneCart,
  vipLoungeStaffModels.singer,
  vipLoungeStaffModels.pianist,
  vipLoungeStaffModels.bandSession1,
  vipLoungeStaffModels.bandSession2,
  vipLoungeStaffModels.chorus1,
  vipLoungeStaffModels.chorus2,
  vipLoungeStaffModels.chorus3,
  vipLoungeStaffModels.chorus4,

  // 3. 뒷벽 대형 와인바 존
  vipLoungeFurnitureModels.item3,
  vipLoungeFurnitureModels.wineFridge1,
  vipLoungeFurnitureModels.wineFridge2,
  vipLoungeFurnitureModels.wineFridge3,
  vipLoungeFurnitureModels.wineFridge4,
  vipLoungeFurnitureModels.barStool1,
  vipLoungeFurnitureModels.barStool2,
  vipLoungeFurnitureModels.barStool3,
  vipLoungeFurnitureModels.barStool4,
  vipLoungeFurnitureModels.item13,
  vipLoungeFurnitureModels.item14,
  vipLoungeFurnitureModels.cocktailCherry,
  vipLoungeFurnitureModels.cocktailPeach,
  vipLoungeFurnitureModels.item15,
  vipLoungeStaffModels.bartenderMale,
  vipLoungeStaffModels.bartenderFemale,

  // 4. 홀 좌·우 1인 가죽 소파 & 사이드 소파/카트
  vipLoungeFurnitureModels.sofaSingle1,
  vipLoungeFurnitureModels.sofaSingle2,
  vipLoungeFurnitureModels.sofaSingle3,
  vipLoungeFurnitureModels.sofaSingle4,
  vipLoungeFurnitureModels.sofaSingle5,
  vipLoungeFurnitureModels.sofaSingle6,
  vipLoungeFurnitureModels.rightWallSofa1,
  vipLoungeFurnitureModels.rightWallSofa2,
  vipLoungeFurnitureModels.rightChampagneCart,

  // 5. 우측 당구 & 리프레시먼트 존
  vipLoungeBilliardsModels.billiards1,
  vipLoungeBilliardsModels.billiards2,
  vipLoungeBilliardsModels.cueRack1,
  vipLoungeBilliardsModels.cueRack2,
  vipLoungeFurnitureModels.item4,
  vipLoungeFurnitureModels.item5,

  // 6. 남서쪽 벽난로 & 흔들의자 & 테이블 존
  vipLoungeFurnitureModels.fireplace1,
  vipLoungeFurnitureModels.fireplace2,
  vipLoungeFurnitureModels.fireplace3,
  vipLoungeFurnitureModels.swing1,
  vipLoungeFurnitureModels.swing2,
  vipLoungeFurnitureModels.swing3,
  vipLoungeFurnitureModels.swing4,
  vipLoungeFurnitureModels.fireplaceTable1,
  vipLoungeFurnitureModels.fireplaceTable2,
  vipLoungeFurnitureModels.fireplaceTable3,
  vipLoungeFurnitureModels.fireplaceTable4,

  // 7. 전방 전시용차 & 레이싱 모델 / 전역 워킹 모델 6명
  { ...vipLoungeFurnitureModels.item17, snapBottomY: 0.16, anim: { type: 'spin', speed: 0.25 } },
  vipLoungeStaffModels.carPoseModel,
  vipLoungeStaffModels.racingModel1,
  vipLoungeStaffModels.racingModel2,
  vipLoungeStaffModels.racingModel3,
  vipLoungeStaffModels.racingModel4,
  vipLoungeStaffModels.racingModel5,
  vipLoungeStaffModels.racingModel6,

  // 8. 출구 포탈 양옆 조각상 & 코너/벽면 로비화분
  vipLoungeFurnitureModels.statueLeft,
  vipLoungeFurnitureModels.statueRight,
  vipLoungeFurnitureModels.plant1,
  vipLoungeFurnitureModels.plant2,
  vipLoungeFurnitureModels.plant3,
  vipLoungeFurnitureModels.plant4,
  vipLoungeFurnitureModels.plant5,
  vipLoungeFurnitureModels.plant6,
  vipLoungeFurnitureModels.plant7,
  vipLoungeFurnitureModels.plant8,
  vipLoungeFurnitureModels.plant10,

  // 9. 컨시어지 스태프, 순찰 웨이터, 가드, 어텐더, VIP 게스트
  vipLoungeStaffModels.staff1,
  vipLoungeStaffModels.staff2,
  vipLoungeStaffModels.waiterLeft,
  vipLoungeStaffModels.waiterRight,
  vipLoungeStaffModels.guard1,
  vipLoungeStaffModels.guard2,
  vipLoungeStaffModels.guard3,
  vipLoungeStaffModels.attendant1,
  vipLoungeStaffModels.attendant2,
  vipLoungeStaffModels.poolGuest1,

  // 10. 천장 샹들리에 4기
  vipLoungeLightingModels.fixture1,
  vipLoungeLightingModels.fixture2,
  vipLoungeLightingModels.fixture3,
  vipLoungeLightingModels.fixture4,

  vipLoungeFurnitureModels.christmasTree1,
  vipLoungeFurnitureModels.christmasTree2,
  vipLoungeFurnitureModels.christmasTree3,
  vipLoungeFurnitureModels.christmasTree4,
// 8. 출구 포탈 양옆 조각상 & 코너/벽면 로비화분 & 신규 디스플레이 장식
  vipLoungeFurnitureModels.plant3,
  vipLoungeFurnitureModels.plant4,
  vipLoungeFurnitureModels.plant5,
  vipLoungeFurnitureModels.plant6,
  vipLoungeFurnitureModels.plant7,
  vipLoungeFurnitureModels.plant8,
  vipLoungeFurnitureModels.plant10,

  vipLoungeFurnitureModels.perfumeDisplay1,
  vipLoungeFurnitureModels.jewelryDisplay1,
  vipLoungeFurnitureModels.jewelryDisplay2,
  vipLoungeFurnitureModels.leatherDisplay1,
];