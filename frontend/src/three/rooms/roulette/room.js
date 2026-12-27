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
import { gameRoomGuides } from '../../common/gameRoomGuides.js';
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
      ...gameRoomGuides['roulette-room'],
      x: x + Math.sin(rotY) * deskOffset,
      z: z + Math.cos(rotY) * deskOffset,
      color: 0x10291f,
      compact: true,
      staffYaw: rotY,
      speakingRange: 1.25,
      staffLight: 13,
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
