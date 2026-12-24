import { speakAtMasterVolume } from "../../../settings/audioMixer.js";
import { slotModels } from './models.js';
import { slotMovement } from './movement.js';
import { slotSeats } from './seats.js';
import { slotInteractables } from './interactions.js';
import { buildSlotInterior } from './interior.js';
import { createSlotPlayRuntime } from './playRuntime.js';
import { addRoomGuideDisplay, withRoomGuide } from '../../common/roomGuideDisplay.js';
import { slotStaffModels } from './staff.js';
import { addSlotGuidePages } from './guidePages.js';

const size = { width: 16, height: 6.5, depth: 18 };

export const slotRoom = {
  id: 'slot-room',
  bannerName: 'SLOT ARCADE · 슬롯 아케이드',
  size,
  theme: {
    floorColor: 0x481e28,
    wallColor: 0x26160f,
    ceilingColor: 0x1c120e,
    accentColor: 0xb98245,
  },
  ...slotMovement,
  models: slotModels,
  interactables: slotInteractables,
  seats: slotSeats,
  lights: [
    { type: 'point', color: 0xffc284, intensity: 32, distance: 12, pos: [0, 3.52, -3.0], castShadow: true },
    { type: 'point', color: 0xffd6a4, intensity: 29, distance: 12, pos: [0, 3.52, 3.1] },
    { type: 'point', color: 0xf1a664, intensity: 12, distance: 5.5, pos: [-5.3, 2.8, -3.4] },
    { type: 'point', color: 0xf1a664, intensity: 12, distance: 5.5, pos: [5.3, 2.8, -3.4] },
    { type: 'point', color: 0xf1b478, intensity: 12, distance: 5.5, pos: [-5.3, 2.8, 3.1] },
    { type: 'point', color: 0xf1b478, intensity: 12, distance: 5.5, pos: [5.3, 2.8, 3.1] },
  ],
    buildInterior(group) {
    buildSlotInterior(group, size);

        const { pos: [x, , z], rotY } = slotStaffModels.staff1;
    const deskOffset = 0.7;

    addRoomGuideDisplay(group, {
      x: x + Math.sin(rotY) * deskOffset,
      z: z + Math.cos(rotY) * deskOffset,
      color: 0x182b23,
      compact: true,
      staffYaw: rotY,
      speakingRange: 1.35,
      title: '슬롯 아케이드 안내',
      lines: [
        '기계 앞에서 E를 눌러 게임을 시작하세요.',
        '칩 금액을 고른 뒤 레버를 당기거나 스핀 버튼을 누르세요.',
        '기계마다 멀티라인, 프리스핀, 홀드 앤 스핀 등 게임 규칙이 달라요.',
      ],
      sections: [],
      gestures: [
        ['🤏 ↓', '클래식 레버', '주먹을 쥐면 레버가 당겨집니다.'],
        ['👆', '디지털 스핀 버튼', '검지로 버튼을 가리킨 뒤 손을 카메라 쪽으로 밀어 누르세요.'],
      ],
        
    });
  },

  createRuntime: withRoomGuide(createSlotPlayRuntime, {
    existingStaff: true,
        existingStaff: true,
    addGuidePages: addSlotGuidePages,
    onOpen() {
      const speech = window.speechSynthesis;
      if (!speech || !window.SpeechSynthesisUtterance || speech.speaking) return;

      const greeting = new SpeechSynthesisUtterance(
        '어서 오세요. 슬롯 아케이드에 오신 걸 환영합니다.',
      );
      greeting.lang = 'ko-KR';
      speakAtMasterVolume(speech, greeting);
    },
  }),
};
