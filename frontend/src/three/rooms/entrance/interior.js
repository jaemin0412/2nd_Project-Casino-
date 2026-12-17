import { addZoneDivider, createZoneSign } from '../../common/roomHelpers';
import { addRooftopElevator, addEntranceRunner } from './rooftopElevator.js';
import { buildEntrancePortals } from './portals.js';
import { buildEntranceClassicalDecor } from './classicalDecor.js';

export function buildEntranceInterior(group) {
  // 입구부터 로비 문까지 이어지는 확장 롱 레드카펫
  addEntranceRunner(group);
  addRooftopElevator(group);

  // 클래식 야간 외관 + 화로 기둥 + 포토월 + 웰컴 데스크 적용
  buildEntranceClassicalDecor(group, { width: 16, height: 7.5, depth: 30 });

  // 양옆 레드카펫 벨벳 차단봉
  addZoneDivider(group, -2.5, 9.5, -2.5, -9.5);
  addZoneDivider(group, 2.5, 9.5, 2.5, -9.5);

  // 정면 상단 웰컴 간판 (depth 30에 맞춰 z: -14.72로 이동)
  const sign = createZoneSign('WELCOME TO CASH-NO', 'ROYAL GRAND CASINO', '#f5d78e', 5.4, 1.3);
  sign.position.set(0, 5.0, -14.72);
  group.add(sign);

  // 메인 로비로 들어가는 대형 포탈 문
  buildEntrancePortals(group);
}