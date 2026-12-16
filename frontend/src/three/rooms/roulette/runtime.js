import * as THREE from 'three';
import { WHEEL_NUMBERS } from '../../../games/roulette/wheelNumbers.js';
import { createRouletteDealer, RELEASE_ANGLE, RELEASE_DURATION } from '../../games/roulette/rouletteDealer.js';
import { WHEEL_X } from '../../games/roulette/rouletteTable.js';
import { makeLanding, sampleLanding } from '../../games/roulette/rouletteLanding.js';
import { createRouletteBallSfx } from '../../../utils/rouletteSfx.js';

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
  const ballSfx = createRouletteBallSfx();
  let rattled = false;
  let dealer;
  let phase = 'idle';
  let elapsed = 0;
  let angle = RELEASE_ANGLE;
  let winningNumber = null;
  let landing;
  let settle;
  let onPocket;
  let turns;
  let cameraMix = 0;
  let phaseTime = 0;
  const wheelTarget = new THREE.Vector3();
  const overhead = new THREE.Vector3();
  const headOn = new THREE.Quaternion();
  const lookMatrix = new THREE.Matrix4();
  let idleStep = 0;
  createRouletteDealer(table, () => alive).then((loaded) => { dealer = loaded; }).catch((error) => {
    if (alive) console.warn('룰렛 딜러 모델을 불러오지 못했습니다.', error);
  });

  function placeBall(radius, height) {
    ball.position.set(WHEEL_X + Math.cos(angle) * radius, height, Math.sin(angle) * radius);
  }

  function finish(hide) {
    ballSfx.stop();
    phase = 'idle';
    if (hide) ball.visible = false;
    cameraMix = 0;
    onPocket = null;
    settle?.();
    settle = null;
  }

  return {
    startSpin() {
      finish(true);
      phase = 'ready';
      phaseTime = 0;
      turns = 8 + Math.floor(Math.random() * 13);
      elapsed = 0;
      winningNumber = null;
      angle = RELEASE_ANGLE;
    },
    showResult(number, onLand) {
      if (number == null || number === '' || phase === 'idle') return;
      number = Number(number);
      if (!WHEEL_NUMBERS.includes(number)) return;
      winningNumber = number;
      onPocket = onLand;
      return new Promise((resolve) => {
        settle = resolve;
      });
    },
    stopSpin() {
      finish(true);
    },
    applyCamera(camera, seat) {
      camera.position.copy(seat);
      if (!cameraMix) return;
      table.localToWorld(wheelTarget.set(WHEEL_X, 0, 0));
      table.localToWorld(overhead.set(WHEEL_X, 5.65, 0.36));
      camera.position.lerp(overhead, cameraMix);
      lookMatrix.lookAt(camera.position, wheelTarget, camera.up);
      camera.quaternion.slerp(headOn.setFromRotationMatrix(lookMatrix), cameraMix);
    },
    update(dt) {
      elapsed += dt;
      phaseTime += dt;
      const overheadActive = ['rolling', 'landing', 'hold'].includes(phase);
      cameraMix = THREE.MathUtils.damp(cameraMix, overheadActive ? 1 : 0, 2.1, dt);
      if (phase === 'ready' && phaseTime >= 0.8) {
        phase = 'launch';
        phaseTime = 0;
      }
      if (phase === 'hold' && phaseTime >= 1.1) {
        phase = 'return';
      }
      if (phase === 'return' && cameraMix < 0.025) finish(false);
      if (rotatePod) pod.rotation.y += dt * .25;
      idleStep += dt;
      if (phase === 'launch') {
        const grip = dealer?.update('LAUNCH', phaseTime, dt);
        placeBall(TRACK_RADIUS, TRACK_HEIGHT);
        if (grip) {
          const blend = THREE.MathUtils.smoothstep(phaseTime, RELEASE_DURATION * .72, RELEASE_DURATION);
          ball.position.lerpVectors(grip, ball.position, blend);
          ball.position.y += Math.sin(blend * Math.PI) * .16;
          ball.visible = true;
        }
        if (phaseTime < RELEASE_DURATION) return;
        idleStep = 0;
        ball.visible = true;
        phase = 'rolling';
        ballSfx.startRoll();
      } else if (idleStep >= 1 / 24) {
        dealer?.update('WAITING', 0, idleStep);
        idleStep = 0;
      }

      if (phase === 'rolling') {
        rotor.rotation.y += dt * 1.5;
        const end = RELEASE_ANGLE + turns * Math.PI * 2;
        const remaining = Math.max(0, end - angle);
        const speed = 6.5 + 6 * Math.min(1, remaining / (Math.PI * 2));
        angle = Math.min(end, angle + dt * speed);
        placeBall(TRACK_RADIUS, TRACK_HEIGHT);
        if (angle < end || winningNumber === null) return;
        landing = makeLanding(
          WHEEL_NUMBERS.indexOf(winningNumber), WHEEL_NUMBERS.length, winningNumber,
          elapsed * 1000, angle, rotor.rotation.y, true,
        );
        phase = 'landing';
        ballSfx.slowRoll();
      }
      if (phase === 'landing') {
        const frame = sampleLanding(landing, elapsed * 1000);
        rotor.rotation.y = frame.wheel;
        angle = frame.angle;
        placeBall(frame.radius, frame.height);

const landingTime = (elapsed * 1000 - landing.startedAt) / 1000;
if (!rattled && !frame.done && landingTime >= landing.approachTime) {
  rattled = true;
  ballSfx.rattle();
}

if (frame.done) {
  ballSfx.land();
          phase = 'hold';
          onPocket?.();
          onPocket = null;
          phaseTime = 0;
        }
      }
    },
    dispose() {
      alive = false;
      dealer?.model.traverse((node) => node.skeleton?.dispose());
      finish(true);
    },
  };
}
