import { speakAtMasterVolume } from "../../../settings/audioMixer.js";
import { createApp } from 'vue';
import { CylinderGeometry, Mesh, MeshStandardMaterial } from 'three';
import RouletteTutorial from '../../../components/games/roulette/RouletteTutorial.vue';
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
  bannerName: 'ABYSS ROULETTE · 심해 룰렛실',
  size: { width: 20, height: 7.2, depth: 20 },
  theme: {
    floorColor: 0x0d202a,
    wallColor: 0x071b25,
    ceilingColor: 0x07131c,
    accentColor: 0xb7a477,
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
      color: 0x81d4ea,
      intensity: 24,
      distance: 11,
      pos: [0, 3.3, -4.4],
    },
    {
      type: 'point',
      color: 0xffe6c5,
      intensity: 18,
      distance: 4,
      pos: [2.2, 2.7, 8.8],
    },
  ],
    buildInterior(group) {
    buildRouletteInterior(group);
    const guideLamp = new Mesh(
      new CylinderGeometry(0.15, 0.22, 0.16, 16),
      new MeshStandardMaterial({ color: 0xb39863, roughness: 0.3, metalness: 0.65, emissive: 0x75552f }),
    );
    guideLamp.position.set(2.25, 2.78, 8.8);
    group.add(guideLamp);

        const { pos: [x, , z], rotY } = rouletteStaffModels.staff1;
    const deskOffset = 0.7;

    addRoomGuideDisplay(group, {
      x: x + Math.sin(rotY) * deskOffset,
      z: z + Math.cos(rotY) * deskOffset,
      color: 0x10291f,
      compact: true,
      staffYaw: rotY,
      speakingRange: 1.25,
      staffLight: 13,
      title: '유러피안 룰렛 안내',
      lines: [
        '중앙 룰렛 테이블에 다가가 E를 눌러 참가하세요.',
        '베팅판에서 원하는 숫자나 빨강·검정 같은 구역을 고르세요.',
        '칩을 놓은 뒤 다른 칸은 추가 베팅으로, 모두 제출하려면 BAT!를 선택하세요.',
        '휠이 멈추면 구슬이 들어간 칸에서 당첨 번호를 확인할 수 있어요.',
      ],
      sections: [],
      gestures: [
        ['👆', '베팅 구역 선택', '검지로 원하는 숫자나 구역을 약 0.75초 가리키세요.'],
        ['👆 → ✊', '칩 담기', '칩을 2초 가리켜 고정하고, 손을 펴 보인 뒤 주먹을 쥐어 칩 한 개를 놓으세요.'],
        ['👆 ↓', '고정 해제와 확정', '검지를 아래로 내려 고정을 푼 뒤 BAT!를 가리켜 확정하세요.'],
      ],
    });
  },
  createRuntime: withRoomGuide(createRouletteRuntime, {
    existingStaff: true,
    mountTutorial(host, switchTarget, close) {
      const app = createApp(RouletteTutorial, { switchTarget, onComplete: close });
      app.mount(host);
      return () => app.unmount();
    },
    onOpen() {
      const speech = window.speechSynthesis;
      if (!speech || !window.SpeechSynthesisUtterance || speech.speaking) return;

      const greeting = new SpeechSynthesisUtterance(
        '어서 오세요. 룰렛룸에 오신 걸 환영합니다.',
      );
      greeting.lang = 'ko-KR';
      speakAtMasterVolume(speech, greeting);
    },
  }),
};
