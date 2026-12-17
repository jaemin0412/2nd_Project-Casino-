import { ELEVATOR_THRESHOLD } from './rooftopElevator.js';

export const entranceInteractables = [
  { id: 'rooftop-elevator', type: 'elevator-exit', name: '엘리베이터 호출', pos: [1.43, 0, ELEVATOR_THRESHOLD - .48], radius: 1.35 },
  { id: 'lobby-room', type: 'portal', name: '메인 로비 입장', pos: [0, 0, -14.0], radius: 2.8 },
  { id: 'entrance-doorman', type: 'doorman', name: '도어맨 안내 듣기', pos: [-2.8, 0, 11.8], radius: 2.4 },
  { id: 'entrance-reception', type: 'reception', name: '웰컴 체크인 데스크', pos: [5.0, 0, -1.5], radius: 2.6 },
  { id: 'entrance-photowall', type: 'photo-zone', name: '레드카펫 포토월 촬영', pos: [-6.5, 0, -1.5], radius: 2.8 },
  { id: 'valet-car-l', type: 'test-drive', name: 'G클래스', pos: [-5.5, 0, 7.6], radius: 3.0 },
  { id: 'valet-car-r', type: 'display-car', name: '발렛 슈퍼카 구경', pos: [5.5, 0, 7.6], radius: 3.0 },
];