import { entranceStaffModels } from './staff.js';
import { entranceLightingModels } from './lighting.js';

// Entrance: 기존 models 값과 배열 순서를 그대로 보존합니다.
export const entranceModels = [
    // 입구 양옆 환영 컨시어지 스태프
    entranceStaffModels.staff1,
    entranceStaffModels.staff2,

    // 통로 천장 샹들리에 2기
    entranceLightingModels.fixture1,
    entranceLightingModels.fixture2,

    // 메인 로비 입장 문 양옆 VIP 가드
    entranceStaffModels.staff3,
    entranceStaffModels.staff4,
  ];
