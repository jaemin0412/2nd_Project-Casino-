import * as THREE from 'three';
import { WHEEL_NUMBERS } from '../../../games/roulette/wheelNumbers.js';
import { createRouletteDealer, RELEASE_ANGLE, RELEASE_DURATION } from '../../games/roulette/rouletteDealer.js';
import { WHEEL_X } from '../../games/roulette/rouletteTable.js';
import { makeLanding, sampleLanding } from '../../games/roulette/rouletteLanding.js';

const TRACK_RADIUS = 2.33;
const TRACK_HEIGHT = 0.205;

export function createRouletteRuntime({ group }) {
  const table = group.getObjectByName('roulette-live-table');
  const rotor = group.getObjectByName('roulette-live-rotor');
  const pod = group.getObjectByName('roulette-dealer-pod');
  const rotatePod = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(.072, 22, 16),
    new THREE.MeshStandardMaterial({ color: 0xfff6e4, roughness: .22 }),
  );
  ball.visible = false;
  table.add(ball);

  let alive = true;
  let dealer;
  let phase = 'idle';
  let elapsed = 0;
  let angle = RELEASE_ANGLE;
  let winningNumber = null;
  let landing;
  let settle;
  let resultTimeout;
  let idleStep = 0;
  createRouletteDealer(table, () => alive).then((loaded) => { dealer = loaded; }).catch((error) => {
    if (alive) console.warn('룰렛 딜러 모델을 불러오지 못했습니다.', error);
  });

  function placeBall(radius, height) {
    ball.position.set(WHEEL_X + Math.cos(angle) * radius, height, Math.sin(angle) * radius);
  }

  function finish(hide) {
    phase = 'idle';
    if (hide) ball.visible = false;
    clearTimeout(resultTimeout);
    settle?.();
    settle = null;
  }

  return {
    startSpin() {
      finish(true);
      phase = 'launch';
      elapsed = 0;
      winningNumber = null;
      angle = RELEASE_ANGLE;
    },
    showResult(number) {
      if (number == null || number === '' || phase === 'idle') return;
      number = Number(number);
      if (!WHEEL_NUMBERS.includes(number)) return;
      winningNumber = number;
      return new Promise((resolve) => {
        settle = resolve;
        resultTimeout = setTimeout(() => {
          const index = WHEEL_NUMBERS.indexOf(number);
          angle = index * Math.PI * 2 / WHEEL_NUMBERS.length - rotor.rotation.y;
          placeBall(1.51, -.118);
          ball.visible = true;
          finish(false);
        }, 8000);
      });
    },
    stopSpin() {
      finish(true);
    },
    update(dt) {
      elapsed += dt;
      if (rotatePod) pod.rotation.y += dt * .25;
      idleStep += dt;
      if (phase === 'launch') {
        const grip = dealer?.update('LAUNCH', elapsed, dt);
        placeBall(TRACK_RADIUS, TRACK_HEIGHT);
        if (grip) {
          const blend = THREE.MathUtils.smoothstep(elapsed, RELEASE_DURATION * .72, RELEASE_DURATION);
          ball.position.lerpVectors(grip, ball.position, blend);
          ball.position.y += Math.sin(blend * Math.PI) * .16;
          ball.visible = true;
        }
        if (elapsed < RELEASE_DURATION) return;
        ball.visible = true;
        phase = 'rolling';
      } else if (idleStep >= 1 / 24) {
        dealer?.update('WAITING', 0, idleStep);
        idleStep = 0;
      }

      if (phase === 'rolling') {
        rotor.rotation.y += dt * 1.5;
        angle += dt * 5;
        placeBall(TRACK_RADIUS, TRACK_HEIGHT);
        if (winningNumber === null) return;
        landing = makeLanding(
          WHEEL_NUMBERS.indexOf(winningNumber), WHEEL_NUMBERS.length, winningNumber,
          elapsed * 1000, angle, rotor.rotation.y,
        );
        phase = 'landing';
      }
      if (phase === 'landing') {
        const frame = sampleLanding(landing, elapsed * 1000);
        rotor.rotation.y = frame.wheel;
        angle = frame.angle;
        placeBall(frame.radius, frame.height);
        if (frame.done) finish(false);
      }
    },
    dispose() {
      alive = false;
      dealer?.model.traverse((node) => node.skeleton?.dispose());
      finish(true);
    },
  };
}
