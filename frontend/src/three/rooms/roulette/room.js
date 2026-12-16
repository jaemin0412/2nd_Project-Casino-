import { rouletteModels } from './models.js';
import { rouletteMovement } from './movement.js';
import { rouletteSeats } from './seats.js';
import { rouletteInteractables } from './interactions.js';
import { createRouletteRuntime } from './runtime.js';
import { buildRouletteInterior } from './interior.js';
import { addRoomGuideDisplay, withRoomGuide } from '../../common/roomGuideDisplay.js';
import { rouletteStaffModels } from './staff.js';

export const rouletteRoom = {
  id: 'roulette-room',
  bannerName: 'ROULETTE ROOM · 유러피안 룰렛실',
  size: { width: 20, height: 7.2, depth: 20 },
  theme: {
    floorColor: 0x0d241b,
    wallColor: 0x0f1a16,
    ceilingColor: 0x09110e,
    accentColor: 0x34d399,
  },
  ...rouletteMovement,
  models: rouletteModels,
  interactables: rouletteInteractables,
  seats: rouletteSeats,
    lights: [
    {
      type: 'point',
      color: 0xffdfb0,
      intensity: 80,
      distance: 16,
      pos: [0, 3.9, 0.5],
      castShadow: true,
    },
    {
      type: 'point',
      color: 0xffbd80,
      intensity: 24,
      distance: 11,
      pos: [0, 3.3, -4.4],
    },
  ],
    buildInterior(group) {
    buildRouletteInterior(group);

        const { pos: [x, , z], rotY } = rouletteStaffModels.staff1;
    const deskOffset = 0.7;

    addRoomGuideDisplay(group, {
      x: x + Math.sin(rotY) * deskOffset,
      z: z + Math.cos(rotY) * deskOffset,
      color: 0x10291f,
      compact: true,
      staffYaw: rotY,
      speakingRange: 1.35,
      title: '유러피안 룰렛 안내',
      lines: [
        '중앙 룰렛 테이블에 다가가 E를 눌러 참가하세요.',
        '베팅판에서 원하는 숫자나 빨강·검정 같은 구역을 고르세요.',
        '칩을 담은 뒤 담기 완료 → 베팅 확정을 누르세요.',
        '휠이 멈추면 구슬이 들어간 칸에서 당첨 번호를 확인할 수 있어요.',
      ],
      sections: [],
      gestures: [
        ['👆 → 🤏', '베팅 구역 선택', '검지로 가리킨 뒤 엄지와 검지를 모아 선택하세요.'],
        ['👆 ↔ → ✊', '칩 담기', '검지를 좌우로 움직여 칩을 고르고, 손바닥을 보인 뒤 주먹을 쥐세요.'],
        ['👆 ↓ → ✊', '확인하고 베팅 확정', '검지를 아래로 내려 확인한 뒤, 손바닥을 펴고 다시 주먹을 쥐세요.'],
      ],
    });
  },
  createRuntime: withRoomGuide(createRouletteRuntime, {
    existingStaff: true,
    onOpen() {
      const speech = window.speechSynthesis;
      if (!speech || !window.SpeechSynthesisUtterance || speech.speaking) return;

      const greeting = new SpeechSynthesisUtterance(
        '어서 오세요. 룰렛룸에 오신 걸 환영합니다.',
      );
      greeting.lang = 'ko-KR';
      speech.speak(greeting);
    },
  }),
};
