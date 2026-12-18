import * as THREE from 'three';
import { createPlayerAvatarController } from '../common/playerAvatar.js';
import { IronManSkin } from './ironman/IronManSkin.js';

import { SasukeSkin } from './sasuke/SasukeSkin.js';

const SKINS = { IRONMAN: IronManSkin, SASUKE: SasukeSkin };

export class SkinAvatarController {
  constructor({ scene }) {
    this.scene = scene;
    this.defaultAvatar = createPlayerAvatarController({ scene });
    this.skin = null;
    this.mode = 'first';
    this.position = new THREE.Vector3();
    this.yaw = 0;
    this.loadingId = 0;
    this.flight = false;
    this.up = false;
    this.down = false;
    this.lastSpace = -Infinity;
  }

  get playerRoot() { return this.skin?.group || this.defaultAvatar.playerRoot; }
  isSkinActive() { return Boolean(this.skin); }
  getMode() { return this.mode; }

  setMode(mode) {
    this.mode = mode;
    this.defaultAvatar.setMode(this.skin ? 'first' : mode);
    this.skin?.setMode(mode);
    return mode;
  }

  async setSkin(code) {
    if (code && !SKINS[code]) throw new Error('지원하지 않는 스킨입니다.');
    if (this.requestedCode === code) return;
    this.requestedCode = code;
    const id = ++this.loadingId;
    this.stopFlight();
    if (!code) {
      this.skin?.dispose();
      this.skin = null;
      this.code = null;
      this.setMode(this.mode);
      return;
    }
    const pending = new SKINS[code](this.scene);
    try {
      const loaded = await pending.load();
      if (id !== this.loadingId || !loaded) { pending.dispose(); return; }
      this.skin?.dispose();
      this.skin = pending;
      this.code = code;
      pending.syncTransform(this.position, this.yaw);
      this.setMode(this.mode);
    } catch (error) {
      pending.dispose();
      if (id === this.loadingId) this.requestedCode = this.code;
      throw error;
    }
  }

  syncTransform(position, yaw) {
    this.position.copy(position);
    this.yaw = yaw;
    this.defaultAvatar.syncTransform(position, yaw);
    this.skin?.syncTransform(position, yaw);
  }

  update(delta, state) {
    if (this.skin) {
      this.skin.flying = this.flight;
      this.skin.update(delta, state);
    } else this.defaultAvatar.update(delta, state);
  }

  attachAccessory(name, object) {
    return this.defaultAvatar.attachAccessory(name, object);
  }

  triggerAction(action, speed) {
    return this.skin ? this.skin.triggerAction(action, speed) : this.defaultAvatar.triggerAction(action, speed);
  }

  handleSpace(now) {
    if (this.code !== 'IRONMAN') return false;
    this.up = true;
    if (now - this.lastSpace < 650) {
      this.flight = !this.flight;
      this.lastSpace = -Infinity;
      return true;
    }
    this.lastSpace = now;
    return this.flight;
  }

  isFlying() { return this.flight; }
  get speed() { return this.flight ? 6.2 : null; }
  get jumpMultiplier() { return this.code === 'SASUKE' ? 1.18 : 1; }

  handleKeyUp(code) {
    if (code === 'Space') this.up = false;
    if (code === 'KeyC') this.down = false;
  }

  handleDescend() {
    if (!this.flight) return false;
    this.down = true;
    return true;
  }

  stepFlight(position, floorEye, ceiling, delta, locked) {
    if (!this.flight) return;
    const direction = locked ? Number(this.up) - Number(this.down) : 0;
    const minimum = floorEye + 0.3;
    const maximum = Number.isFinite(ceiling) ? ceiling - 0.55 : minimum + 2;
    if (maximum < minimum) { this.stopFlight(); return; }
    position.y = THREE.MathUtils.clamp(position.y + direction * 2.8 * delta, minimum, maximum);
  }

  stopFlight() {
    this.flight = false;
    this.up = this.down = false;
    this.lastSpace = -Infinity;
    this.skin?.stopEffects();
  }

  dispose() {
    this.loadingId++;
    this.skin?.dispose();
    this.defaultAvatar.dispose();
    this.skin = null;
  }
}