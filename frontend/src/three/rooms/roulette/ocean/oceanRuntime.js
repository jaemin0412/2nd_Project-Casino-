import { setMediaVolume } from "../../../../settings/audioMixer.js";
import * as THREE from 'three';
import { sound } from '../../../../utils/sound.js';
import { createOceanWildlife } from './oceanWildlife.js';

export function createOceanRuntime({ group }) {
  const state = group.userData.rouletteOcean;
  if (!state) return null;
  const listener = new THREE.Vector3(0, 1.7, 5.6);
  const impactAudio = new Audio('/audio/sfx/ocean-glass-impact.wav');
  impactAudio.preload = 'auto';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shake;
  let time = 0;
  let lastSound = -Infinity;
  let impactCount = 0;
  function onImpact(tank, x, y, worldPosition) {
    tank.rippleAge = 0;
    tank.ripple.position.set(x, y, .08);
    tank.ripple.scale.setScalar(.16);
    tank.ripple.visible = true;
    impactCount++;
    const distance = listener.distanceTo(worldPosition);
    const strength = THREE.MathUtils.clamp(1 - distance / 17, 0, 1);
    if (strength <= .08 || time - lastSound < 1.4) return;
    lastSound = time;
    if (!sound.isMuted()) {
      setMediaVolume(impactAudio, Math.min(.65, .15 + strength * .48));
      impactAudio.currentTime = 0;
      impactAudio.play().catch(() => {});
    }
    if (!reducedMotion && strength > .17) {
      const canvas = document.querySelector('.casino-container > canvas');
      if (canvas?.animate) {
        const amount = 1.5 + strength * 3;
        shake?.cancel();
        shake = canvas.animate([
          { transform: 'translate(0, 0)' },
          { transform: 'translate(' + amount + 'px, -1px)' },
          { transform: 'translate(' + -amount * .74 + 'px, 1px)' },
          { transform: 'translate(' + amount * .38 + 'px, -.5px)' },
          { transform: 'translate(' + -amount * .18 + 'px, 0)' },
          { transform: 'translate(0, 0)' },
        ], { duration: 390, easing: 'ease-out' });
      }
    }
  }
  const wildlife = createOceanWildlife(state, onImpact);
  return {
    ready: wildlife.ready,
    get creatures() { return wildlife.fish; },
    get impactCount() { return impactCount; },
    update(dt, context) {
      const delta = Math.min(.07, Math.max(0, dt));
      time += delta;
      if (context?.playerPosition) listener.copy(context.playerPosition);
      wildlife.update(delta);
      for (let i = 0; i < state.particles.length; i++) {
        state.particles[i].position.x = Math.sin(time * .12 + i) * .21;
        state.particles[i].position.y = Math.sin(time * .17 + i) * .11;
      }
      state.caustics.map.offset.set(time * .014 % 1, time * .009 % 1);
      state.caustics.overlay.material.opacity = .38 + Math.sin(time * .85) * .04;
      for (const tank of state.tanks) {
        if (!tank.ripple.visible) continue;
        tank.rippleAge += delta;
        const progress = Math.min(1, tank.rippleAge / .75);
        tank.ripple.scale.setScalar(.16 + progress * .95);
        tank.ripple.material.opacity = .42 * (1 - progress);
        if (progress >= 1) tank.ripple.visible = false;
      }
    },
    dispose() {
      shake?.cancel();
      impactAudio.pause();
      impactAudio.currentTime = 0;
      wildlife.dispose();
    },
  };
}
