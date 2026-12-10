import { vipLoungeFurnitureModels } from './furniture.js';
import { vipLoungeBilliardsModels } from './billiards.js';
import { vipLoungeStaffModels } from './staff.js';
import { vipLoungeLightingModels } from './lighting.js';

export const vipLoungeModels = [
  // 1. 중앙 대형 라운지 소파 & 테이블 위 샴페인 버킷
  vipLoungeFurnitureModels.item1,
  vipLoungeFurnitureModels.item12,

  // 2. 좌측 대형 공연장 존 (가수, 마이크, 피아노 연주자)
  vipLoungeFurnitureModels.item2,
  vipLoungeFurnitureModels.item9,
  vipLoungeStaffModels.singer,
  vipLoungeStaffModels.pianist,

  // 3. 뒷벽 와인바 존 (대형 캐비넷, 냉장고 4개, 바 소품 2종, 카트, 바텐더 2명)
  vipLoungeFurnitureModels.item3,
  vipLoungeFurnitureModels.wineFridge1,
  vipLoungeFurnitureModels.wineFridge2,
  vipLoungeFurnitureModels.wineFridge3,
  vipLoungeFurnitureModels.wineFridge4,
  vipLoungeFurnitureModels.item13,
  vipLoungeFurnitureModels.item14,
  vipLoungeFurnitureModels.item15,
  vipLoungeStaffModels.bartenderMale,
  vipLoungeStaffModels.bartenderFemale,

  // 4. 소파와 당구대 사이 1인 가죽 소파 6개
  vipLoungeFurnitureModels.sofaSingle1,
  vipLoungeFurnitureModels.sofaSingle2,
  vipLoungeFurnitureModels.sofaSingle3,
  vipLoungeFurnitureModels.sofaSingle4,
  vipLoungeFurnitureModels.sofaSingle5,
  vipLoungeFurnitureModels.sofaSingle6,

  // 5. 우측 프라이빗 당구 & 리프레시먼트 존
  vipLoungeBilliardsModels.billiards1,
  vipLoungeBilliardsModels.billiards2,
  vipLoungeFurnitureModels.item4,
  vipLoungeFurnitureModels.item5,

  // 6. 흔들의자 뒤 벽난로 3개 & 흔들의자 4개
  vipLoungeFurnitureModels.fireplace1,
  vipLoungeFurnitureModels.fireplace2,
  vipLoungeFurnitureModels.fireplace3,
  vipLoungeFurnitureModels.swing1,
  vipLoungeFurnitureModels.swing2,
  vipLoungeFurnitureModels.swing3,
  vipLoungeFurnitureModels.swing4,

  // 7. 우측 전방 전시용차 & 레이싱 모델
  { ...vipLoungeFurnitureModels.item17, snapBottomY: 0.16, anim: { type: 'spin', speed: 0.25 } },
  vipLoungeStaffModels.racingModel, 
  

  // 8. 출구 포탈 양옆 대형 조각상 2개
  vipLoungeFurnitureModels.statueLeft,
  vipLoungeFurnitureModels.statueRight,

  // 9. 입구 컨시어지 스태프 2명
  vipLoungeStaffModels.staff1,
  vipLoungeStaffModels.staff2,

  // 10. 천장 샹들리에 2기
  vipLoungeLightingModels.fixture1,
  vipLoungeLightingModels.fixture2,

  vipLoungeStaffModels.waiterLeft,
  vipLoungeStaffModels.waiterRight,
];