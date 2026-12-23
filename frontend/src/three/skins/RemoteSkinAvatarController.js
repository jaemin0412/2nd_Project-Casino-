import { SkinAvatarController } from './SkinAvatarController.js';
import { isTransformable } from './avatarSnapshot.js';

const skillInputs = {
  'sasuke-fireball': 'kick',
  'sasuke-kirin': 'ultimate',
  'hulk-gamma': 'ultimate',
  'ironman-missile': 'kick',
  'ironman-snap': 'ultimate',
  'ironman-beam': 'punch',
};

export class RemoteSkinAvatarController extends SkinAvatarController {
  constructor(scene) {
    super({ scene, remote: true });
    this.setMode('third');
    this.snapshot = null;
    this.loadedSnapshotCode = null;
    this.pendingAction = null;
    this.visibleInRoom = true;
    this.snapshotRevision = 0;
  }

  setSnapshot(snapshot, visible = true) {
    this.snapshot = snapshot;
    this.visibleInRoom = visible;
    const code = visible ? snapshot?.code ?? null : null;
    if (code === this.loadedSnapshotCode) return;
    this.loadedSnapshotCode = code;
    this.pendingAction = null;
    const revision = ++this.snapshotRevision;
    this.setSkin(code).then(() => {
      if (revision !== this.snapshotRevision || !this.visibleInRoom) return;
      this.applySnapshot(true);
    }).catch(error => {
      if (revision === this.snapshotRevision) console.warn('상대 스킨 불러오기 실패', code, error);
    });
  }

  applySnapshot(initial = false) {
    const snapshot = this.snapshot;
    const skin = this.skin;
    if (!snapshot || !skin || snapshot.code !== this.code) return;
    if (isTransformable(this.code)) {
      const transformed = !!snapshot.transformed;
      if (this.code === 'IRONMAN') {
        if (initial) {
          skin.armored = transformed;
          skin.stopEffects();
          skin.activationProgress = transformed ? 1 : 0;
          skin.activation.update(skin.activationProgress, transformed);
        } else if (skin.armored !== transformed) {
          this.toggleIronMan();
        }
        this.flight = transformed && skin.armored && !!snapshot.flying;
      } else {
        if (initial) {
          skin.transformed = transformed;
          skin.growth = transformed ? 1 : 0;
        } else if (skin.transformed !== transformed) {
          this.toggleHulk();
        }
      }
    }
    this.setMode(this.mode);
  }

  triggerNetworkAction(action, speed, context) {
    if (action === 'ironman-transform-on' || action === 'ironman-transform-off') return true;
    if (this.snapshot?.code && this.snapshot.code !== this.code) {
      this.pendingAction = { action, speed, context, until: performance.now() + 1500 };
      return true;
    }
    return this.triggerAction(skillInputs[action] || action, speed, context);
  }

  update(delta, fallbackMotion) {
    if (!this.visibleInRoom) return;
    this.applySnapshot();
    const motion = this.snapshot ? { ...fallbackMotion, ...this.snapshot } : fallbackMotion;
    super.update(delta, motion);
    if (this.pendingAction && this.code === this.snapshot?.code) {
      const pending = this.pendingAction;
      this.pendingAction = null;
      if (performance.now() <= pending.until) this.triggerNetworkAction(pending.action, pending.speed, pending.context);
    }
  }

  get labelHeight() {
    return 2.08 + this.hulkGrowth * 1.5;
  }

  dispose() {
    this.snapshotRevision++;
    this.pendingAction = null;
    super.dispose();
  }
}
