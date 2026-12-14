import * as T from 'three';
import { BLACKJACK_HEROES as H } from './layout.js';
import { createBlackjackEffects } from './effects.js';
import { SafeFlightPath } from './flightPath.js';
import { createBrandPopup } from './brandPopup.js';
import { BLACKJACK_SIZE } from './layout.js';

export function createBlackjackRuntime({ group, camera }) {
  const brandPopup = createBrandPopup(group, camera);
  let dead = false,
    time = 0,
    fxStep = 0;
  const find = (id) => group.children.find((o) => o.name === 'bj-' + id),
    iron = find('ironman'),
    strange = find('strange'),
    hulk = find('hulk'),
    thor = find('thor');
  const effects = createBlackjackEffects(group),
    base = new Map(
      [strange, hulk, thor]
        .filter(Boolean)
        .map((o) => [
          o,
          { position: o.position.clone(), scale: o.scale.clone(), yaw: o.rotation.y },
        ]),
    );
  const orbit = new T.Group();
  orbit.name = 'blackjack-ironman-orbit';
  group.add(orbit);
  let mixer = null,
    feet = [];
  if (iron) {
    group.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(iron),
      center = box.getCenter(new T.Vector3());
    group.remove(iron);
    orbit.add(iron);
    iron.position.sub(center);
    iron.position.y -= 0.04;
    mixer = new T.AnimationMixer(iron);
    const clip = iron.animations.find((a) => a.duration > 0);
    if (clip) {
      const inPlace = clip.clone();
      inPlace.tracks = inPlace.tracks.filter((t) => !t.name.endsWith('.position'));
      mixer.clipAction(inPlace).play();
    }
    feet = ['RightFoot', 'LeftFoot'].map((side) => {
      let found;
      iron.traverse((n) => {
        if (n.isBone && n.name.endsWith(side) && !found) found = n;
      });
      return found;
    });
  }
  const flightPath = iron
    ? new SafeFlightPath({ group, model: iron, orbit, mixer, size: BLACKJACK_SIZE, ...H.ironman })
    : null;
  const footPositions = [new T.Vector3(), new T.Vector3()],
    flight = { position: orbit.position, angle: 0 };
  // Materials are cloned only where runtime movement needs a per-instance appearance.
  const materials = [];
  for (const model of [iron, strange, hulk, thor])
    model?.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = false;
      const clone = (m) => {
        const c = m.clone();
        if (c.isMeshStandardMaterial) {
          c.roughness = Math.max(0.35, c.roughness);
          c.metalness = Math.min(0.65, c.metalness);
        }
        materials.push(c);
        return c;
      };
      o.material = Array.isArray(o.material) ? o.material.map(clone) : clone(o.material);
    });
  function update(dt) {
    if (dead) return;
    dt = Math.max(0, Math.min(dt, 0.1));
    brandPopup.update(dt);
    time += dt;
    fxStep += dt;
    flightPath?.update(dt);
    const angle = flightPath?.angle || 0;
    flight.angle = angle;
    // SafeFlightPath owns the world position and orientation.
    mixer?.update(dt);
    orbit.updateMatrixWorld(true);
    if (strange) {
      const b = base.get(strange);
      strange.position.y = b.position.y + Math.sin(time * 0.9) * 0.14;
      strange.rotation.y = b.yaw + Math.sin(time * 0.35) * 0.065;
    }
    if (hulk) {
      const b = base.get(hulk),
        breath = Math.sin(time * 2.5);
      hulk.scale.set(
        b.scale.x * (1 + breath * 0.008),
        b.scale.y * (1 + breath * 0.004),
        b.scale.z * (1 + breath * 0.014),
      );
      hulk.position.y = b.position.y + Math.max(0, breath) * 0.015;
      hulk.rotation.y = b.yaw + Math.sin(time * 0.8) * 0.018;
    }
    if (thor) {
      const b = base.get(thor);
      thor.position.y = b.position.y + Math.sin(time * 1.4) * 0.012;
    }
    if (fxStep >= 1 / 30) {
      for (let i = 0; i < feet.length; i++) feet[i]?.getWorldPosition(footPositions[i]);
      effects.update(
        time,
        fxStep,
        iron ? flight : null,
        feet.every(Boolean) ? footPositions : null,
      );
      fxStep = 0;
    }
  }
  update(0);
  return {
    update,
    dispose() {
      dead = true;
      mixer?.stopAllAction();
      if (iron) mixer?.uncacheRoot(iron);
      materials.forEach((m) => m.dispose());
      brandPopup.dispose();
      effects.dispose();
    },
    getStatus() {
      return {
        time,
        ironmanClip: iron?.animations[0]?.name || null,
        ironman: !!iron,
        hulk: !!hulk,
        thor: !!thor,
        strange: !!strange,
        orbitPosition: orbit.position.toArray(),
        flightSafety: flightPath?.status(),
      };
    },
  };
}
