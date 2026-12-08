import { vipLoungeFurnitureModels } from './furniture.js';
import { vipLoungeBilliardsModels } from './billiards.js';
import { vipLoungeStaffModels } from './staff.js';
import { vipLoungeLightingModels } from './lighting.js';

// VipLounge: 기존 models 값과 배열 순서를 그대로 보존합니다.
export const vipLoungeModels = [
    // 1. 중앙 대형 라운지 소파 (기존 소파 세트 대체, 폭 약 3.8m)
    vipLoungeFurnitureModels.item1,

    // 2. 좌측 벽 작은 공연장 존
    vipLoungeFurnitureModels.item2,

    // 3. 뒷벽 중앙 와인바 캐비넷 (앞쪽 바 카운터·스툴 유지)
    vipLoungeFurnitureModels.item3,

    // 4. 우측 프라이빗 당구 & 리프레시먼트 존
    vipLoungeBilliardsModels.billiards1,
    vipLoungeBilliardsModels.billiards2,
    vipLoungeFurnitureModels.item4,
    vipLoungeFurnitureModels.item5,

    // 5. 뒷벽 양옆 1인용 소파 & 흔들의자
    vipLoungeFurnitureModels.item6,
    vipLoungeFurnitureModels.item7,
    vipLoungeFurnitureModels.item8,

    // 6. 전담 컨시어지 스태프
    vipLoungeStaffModels.staff1,
    vipLoungeStaffModels.staff2,

    // 7. 천장 샹들리에 2기
    vipLoungeLightingModels.fixture1,
    vipLoungeLightingModels.fixture2,
  ];
