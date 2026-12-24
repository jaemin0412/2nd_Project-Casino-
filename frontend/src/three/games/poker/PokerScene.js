import { bindRendererSettings, createFrameGate } from '../../../settings/graphics.js';
import { POKER_VIEW } from './pokerTuning.js';
import {
  isDealerPresentation,
  sharpenPokerRoom,
  privateCardMaterial,
  tailorPokerSleeve,
} from './presentation.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildPokerInterior } from '../../rooms/poker/interior.js';
import { batchPokerDecor } from '../../rooms/poker/batching.js';
import { buildRoomShell } from '../../common/roomHelpers.js';
import { POKER_CHAIRS } from '../../rooms/poker/layout.js';
import { DealerRig } from '../../common/DealerRig.js';
import { PokerMonitor } from './playerMonitor.js';
import { RightRig } from '../../common/tracking/rightHandRig.js';
import { HeadLook } from '../../common/tracking/headLook.js';
import { applyCardPeek } from '../blackjack/peekGeometry.js';
import { CARD_WIDTH, CARD_HEIGHT, createPlayingCard, disposeCard } from '../../common/cards/playingCard.js';
export class PokerScene {
  constructor(host, callbacks = {}) {
    this.host = host;
    this.dead = false;
    this.cards = new Map();
    this.head = new HeadLook();
    this.head.gain = POKER_VIEW.headGain;
    this.controls = { opened: [false, false], active: -1, progress: 0, holding: false };
    this.inputBlocked = false;
    this.reachUntil = 0;
    this.privateCards = [];
    this.scene = new T.Scene();
    this.scene.background = new T.Color(0x091612);
    this.camera = new T.PerspectiveCamera(58, 1, 0.03, 35);
    this.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(
      Math.min(POKER_VIEW.maxPixelRatio, Math.max(POKER_VIEW.minPixelRatio, devicePixelRatio)),
    );
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    host.append(this.renderer.domElement);
    this.scene.add(this.camera);
    this.monitor = new PokerMonitor(this.scene, callbacks.onCommand);
    this.turnRing = new T.Mesh(new T.RingGeometry(0.35, 0.39, 48),
      new T.MeshBasicMaterial({ color: 0xf6ce76, side: T.DoubleSide }));
    this.turnRing.rotation.x = -Math.PI / 2;
    this.turnRing.visible = false;
    this.scene.add(this.turnRing);
    this.handScene = new T.Scene();
    this.handScene.add(new T.HemisphereLight(0xffefd7, 0x303f56, 1.2));
    const handLight = new T.DirectionalLight(0xffdfb1, 1.8);
    handLight.position.set(1, 4, 3);
    this.handScene.add(handLight);
    this.rig = new RightRig();
    this.armExtension = new T.Mesh(
      new T.CylinderGeometry(0.045, 0.055, 1, 24, 16),
      new T.MeshStandardMaterial({ color: 0x111619, roughness: 0.92 }),
    );
    this.armExtension.visible = false;
    this.armExtension.frustumCulled = false;
    this.handScene.add(this.armExtension);
    this.pointerDown = (e) => {
      const b = this.renderer.domElement.getBoundingClientRect(),
        ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - b.left) / b.width) * 2 - 1,
          (-(e.clientY - b.top) / b.height) * 2 + 1,
        ),
        this.camera,
      );
      const option = this.monitor.pick(ray);
      if (option) {
        this.monitor.click(option);
        return;
      }
      if (this.inputBlocked || !this.monitor.root.visible) return;
      const next = this.privateCards.findIndex((_, index) => !this.controls.opened[index]);
      if (next >= 0 && ray.intersectObject(this.privateCards[next], true).length) {
        callbacks.onCommand?.({ kind: 'peek', index: next });
      }
    };
    this.renderer.domElement.addEventListener('pointerdown', this.pointerDown);
    const pmrem = new T.PMREMGenerator(this.renderer),
      env = new RoomEnvironment();
    this.environment = pmrem.fromScene(env, 0.04);
    this.scene.environment = this.environment.texture;
    pmrem.dispose();
    env.dispose();
    this.scene.add(new T.HemisphereLight(0xffebc7, 0x18352b, 0.65));
    const light = new T.DirectionalLight(0xffdfb1, 1.3);
    light.position.set(1, 5, 3);
    this.scene.add(light);
    const room = new T.Group();
    this.scene.add(room);
    buildRoomShell(room, [], {
      width: 20,
      height: 7.2,
      depth: 20,
      floorColor: 0x101b18,
      wallColor: 0x0b1815,
      ceilingColor: 0x0d1210,
      accentColor: 0xf59e0b,
    });
    buildPokerInterior(room);
    sharpenPokerRoom(room, this.renderer);
    room.updateMatrixWorld(true);
    batchPokerDecor(room);
    // Three-dimensional table lighting stays behind the seat-fixed glass.
    this.showLight = new T.SpotLight(0xffdfad, 63, 12, 0.55, 0.72);
    this.showLight.position.set(-0.8, 4.8, 2.1);
    this.showLight.target.position.set(0, 1.1, 0.5);
    const rim = new T.PointLight(0x74c9ae, 20, 5, 2);
    rim.position.set(0, 2.35, -1.7);
    this.scene.add(this.showLight, this.showLight.target, rim);
    this.scene.environmentIntensity = 0.43;
    this.renderer.toneMappingExposure = 0.85;
    for (const [position, intensity] of [
      [[0, 5, 0.4], 80],
      [[0, 4.2, 4.2], 40],
    ]) {
      const fill = new T.PointLight(0xffd58a, intensity, 22);
      fill.position.set(...position);
      this.scene.add(fill);
    }
    this.packet = [-1, 1].map((s) => {
      const g = new T.Group();
      for (let i = 0; i < 4; i++) {
        const c = createPlayingCard('?');
        c.position.y = i * 0.006;
        g.add(c);
      }
      g.position.set(s * 0.15, 1.11, 0.95);
      this.scene.add(g);
      return g;
    });
    this.seat(1);
    this.resize = () => {
      this.camera.aspect = (host.clientWidth || innerWidth) / (host.clientHeight || innerHeight);
      this.camera.updateProjectionMatrix();
      if (this.seatFrame) {
        const q = this.camera.quaternion.clone();
        this.camera.quaternion.copy(this.baseCamera);
        this.monitor.fit(this.camera);
        this.camera.quaternion.copy(q);
      }
      this.renderer.setSize(host.clientWidth || innerWidth, host.clientHeight || innerHeight);
    };
    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(host);
    this.stopGraphics = bindRendererSettings(this.renderer, this.renderer.getPixelRatio(), this.resize);
    this.drawFrame = createFrameGate();
    this.last = performance.now();
    this.tick(this.last);
  }
  seat(n) {
    const s = POKER_CHAIRS[Math.max(0, Math.min(7, n - 1))];
    this.camera.position.set(s.x, 1.85, s.z);
    this.camera.lookAt(0, 1.35, 0.4);
    this.baseCamera = this.camera.quaternion.clone();
    const position = this.camera.position.clone(),
      forward = new T.Vector3(-s.x, 0, 0.4 - s.z).normalize(),
      right = new T.Vector3(-forward.z, 0, forward.x);
    this.seatFrame = {
      position,
      right,
      forward,
      point: (x, y, d) =>
        new T.Vector3(s.x, y, s.z).addScaledVector(right, x).addScaledVector(forward, d),
    };
    this.monitor.setSeat(this.seatFrame);
    this.monitor.fit(this.camera);
  }
  async start() {
    const handTask = this.rig.load(this.handScene).then(() => {
      if (this.dead) {
        this.rig.dispose();
        return;
      }
      this.rig.root.scale.setScalar(0.55);
      this.rig.poses.point = this.rig.poses.pinch.map((q) => q.clone());
      for (const i of [5, 6, 7, 8]) this.rig.poses.point[i] = this.rig.rest[i].clone();
      this.rig.pose('relaxed', 1);
      tailorPokerSleeve(this.rig, this.armExtension);
    });
    const gltf = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync('/models/' + encodeURIComponent('딜러누나.glb'));
    if (this.dead) return;
    const d = gltf.scene;
    d.updateMatrixWorld(true);
    let b = new T.Box3().setFromObject(d);
    d.scale.setScalar(1.03 / (b.max.y - b.min.y));
    d.updateMatrixWorld(true);
    b.setFromObject(d);
    const center = b.getCenter(new T.Vector3());
    d.position.set(-center.x, 0.8 - b.min.y, 0.4 - center.z);
    this.scene.add(d);
    this.dealer = d;
    this.dealerRig = new DealerRig(d, (phase, t) => ({
      Left: new T.Vector3(
        -0.15 - (phase === 'SHUFFLING' ? Math.sin(t * 5) * 0.055 : 0),
        1.14,
        0.95,
      ),
      Right: new T.Vector3(
        0.15 + (phase === 'SHUFFLING' ? Math.sin(t * 5) * 0.055 : 0),
        1.14,
        phase === 'DEALING' ? 0.95 + Math.sin(((t % 0.65) / 0.65) * Math.PI) * 0.2 : 0.95,
      ),
    }));
    await handTask;
    if (this.dead) return;
    this.loaded = true;
  }
  sync(state) {
    if (this.dead) return;
    this.state = state;
    const actor = state.players?.find((player) => player.active);
    const seat = actor?.house ? { x: 0, z: -1.15 } : POKER_CHAIRS[(actor?.seatNo || 0) - 1];
    this.turnRing.visible = !!seat;
    if (seat) this.turnRing.position.set(seat.x, 0.04, seat.z);
    if (this.roundId !== state.roundId) {
      this.roundId = state.roundId;
      this.controls = { opened: [false, false], active: -1, progress: 0, holding: false };
    }
    const mine = (state.players || []).find((p) => p.self);
    const codes = mine?.cards || [];
    if (JSON.stringify([state.roundId, codes]) !== this.privateCodes) {
      this.privateCards.forEach(disposeCard);
      this.privateCards = [];
      this.privateCodes = JSON.stringify([state.roundId, codes]);
      codes.forEach((code, i) => {
        const card = createPlayingCard(code || '?');
        card.scale.setScalar(POKER_VIEW.privateCardScale);
        card.position.set(
          ((i === 0 ? 485 : 795) / 1280 - 0.5) * this.monitor.width,
          this.monitor.localY(POKER_VIEW.privateCardY),
          0.05,
        );
        card.rotation.set(-Math.PI / 2, 0, 0);
        privateCardMaterial(card);
        const mesh = card.children[0];
        const base = mesh.userData.cardBase;
        let closest = Infinity;
        for (let vertex = 0; vertex < base.length / 3; vertex++) {
          const distance = Math.hypot(base[3 * vertex] - CARD_WIDTH / 2, base[3 * vertex + 2] + CARD_HEIGHT / 2);
          if (distance < closest) {
            closest = distance;
            card.userData.gripVertex = vertex;
          }
        }
        this.monitor.root.add(card);
        this.privateCards.push(card);
      });
    }
    if (state.mySeat !== this.mySeat) {
      this.mySeat = state.mySeat;
      this.seat(this.mySeat || 1);
    }
    const desired = [];
    for (let i = 0; i < (state.board || []).length; i++)
      desired.push({
        key: 'board-' + i,
        code: state.board[i],
        x: (i - 2) * 0.31,
        z: 1.33,
        yaw: 0,
        scale: 0.85,
      });
    for (const [playerIndex, p] of (state.players || []).entries()) {
      const s = p.house ? { x: 0, z: -1.15, yaw: 0 } : POKER_CHAIRS[p.seatNo - 1];
      if (!s) continue;
      const direction = new T.Vector3(-s.x, 0, 0.4 - s.z).normalize(),
        right = new T.Vector3(-direction.z, 0, direction.x);
      for (let i = 0; i < p.cards.length; i++) {
        const v = new T.Vector3(s.x, 1.01, s.z)
          .addScaledVector(direction, p.house ? 0 : 0.95)
          .addScaledVector(right, (i - 0.5) * 0.24);
        desired.push({
          key: p.userId + '-' + i,
          dealIndex: i * (state.players?.length || 2) + playerIndex,
          code: p.self ? '?' : p.cards[i] || '?',
          x: v.x,
          z: v.z,
          yaw: s.yaw || 0,
          scale: 0.68,
        });
      }
    }
    const keys = new Set(desired.map((s) => s.key));
    for (const [key, r] of this.cards)
      if (!keys.has(key)) {
        disposeCard(r.mesh);
        this.cards.delete(key);
      }
    for (const s of desired) {
      let r = this.cards.get(s.key);
      if (r && r.code !== s.code) {
        disposeCard(r.mesh);
        this.cards.delete(s.key);
        r = null;
      }
      if (!r) {
        const mesh = createPlayingCard(s.code);
        mesh.scale.setScalar(s.scale);
        mesh.rotation.set(s.code === '?' ? Math.PI : 0, s.yaw, 0);
        this.scene.add(mesh);
        r = {
          mesh,
          code: s.code,
          dealIndex: s.dealIndex,
          time: performance.now(),
          target: new T.Vector3(s.x, 1.015, s.z),
        };
        this.cards.set(s.key, r);
      }
    }
  }
  setControls(model, blocked = false) {
    this.controls = model;
    this.inputBlocked = blocked;
    this.monitor.sync(this.state, model, blocked, performance.now());

  }
  menuContext() {
    return (
      (this.state?.roundId || 0) +
      ':' +
      (this.state?.phase || '') +
      ':' +
      this.monitor.menu.map((c) => c.kind + ':' + (c.action ?? c.index ?? '')).join()
    );
  }
  menuMove(direction) {
    if (this.inputBlocked) return;
    this.monitor.move(direction);
    this.reachUntil = performance.now() + 900;
  }
  menuSelect() {
    if (this.inputBlocked) return;
    this.reachUntil = performance.now() + 650;
    this.monitor.click(this.monitor.focused());
  }
  updateHand(now, dt) {
    if (!this.rig.root || !this.loaded || !this.seatFrame) return;
    const active = this.controls.active,
      card = this.privateCards[active],
      touching = !!card && this.controls.holding;
    this.rig.root.visible = !!this.state && !isDealerPresentation(this.state.phase);
    this.armExtension.visible = this.rig.root.visible;
    if (!this.rig.root.visible) return;
    this.rig.pose(
      touching ? 'pinch' : now < this.reachUntil ? 'point' : 'relaxed',
      1 - Math.exp(-dt * 12),
    );
    this.camera.updateMatrixWorld(true);
    this.monitor.root.updateMatrixWorld(true);
    const screenPoint = (x, y) => {
      const p = new T.Vector3(x, y, 0.5).unproject(this.camera);
      return this.camera.position
        .clone()
        .addScaledVector(p.sub(this.camera.position).normalize(), 0.72);
    };
    const anchor = screenPoint(0.82, -1.35),
      rest = screenPoint(0.72, -0.9),
      focused = this.monitor.focused();
    const target = touching
      ? card.children[0].localToWorld(new T.Vector3().fromBufferAttribute(
        card.children[0].geometry.attributes.position, card.userData.gripVertex,
      ))
      : now < this.reachUntil && focused
        ? this.monitor.point(focused.x, focused.y)
        : rest;
    target.addScaledVector(this.camera.position.clone().sub(target).normalize(), touching ? 0.009 : 0.045);
    this.rig.root.updateMatrixWorld(true);
    const finger = this.rig.bones[8]
      .getWorldPosition(new T.Vector3())
      .sub(this.rig.bones[0].getWorldPosition(new T.Vector3()))
      .normalize();
    const axis = target.clone().sub(anchor).normalize(),
      q = new T.Quaternion().setFromUnitVectors(finger, axis).multiply(this.rig.root.quaternion);
    this.rig.root.quaternion.slerp(q, 1 - Math.exp(-dt * 8));
    this.rig.root.updateMatrixWorld(true);
    const contact = touching
      ? this.rig.contact(true)
      : this.rig.bones[8].getWorldPosition(new T.Vector3());
    this.rig.root.position.addScaledVector(target.clone().sub(contact), 1 - Math.exp(-dt * 10));
    this.rig.root.updateMatrixWorld(true);
    const cut = this.rig.root.getObjectByName('forearm_R').localToWorld(new T.Vector3(0, -0.51, 0));
    const end = cut.clone().addScaledVector(target.clone().sub(cut).normalize(), 0.15),
      span = end.clone().sub(anchor);
    this.armExtension.position.copy(anchor).add(end).multiplyScalar(0.5);
    this.armExtension.scale.set(1, span.length(), 1);
    this.armExtension.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), span.normalize());
  }
  faceFrame(data) {
    if (data.faceSampled && data.face) this.head.frame(data.face, performance.now(), data.headPose);
  }
  tick = (now) => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.06, (now - this.last) / 1000);
    if (dt < 0.016) return;
    this.last = now;
    if (document.hidden) return;
    if (now - this.head.lastSeen > POKER_VIEW.headLostMs) this.head.target = { yaw: 0, pitch: 0 };
    const look = this.head.update(dt);
    this.camera.quaternion
      .copy(this.baseCamera)
      .multiply(new T.Quaternion().setFromEuler(new T.Euler(look.pitch, look.yaw, 0, 'YXZ')));
    // One seat-fixed console and one private card at a time.
    for (const [i, card] of this.privateCards.entries()) {
      const reveal = this.controls.opened[i]
        ? 1
        : this.controls.active === i
          ? this.controls.progress
          : 0;
      card.userData.reveal = T.MathUtils.damp(card.userData.reveal || 0, reveal, this.controls.opened[i] ? 7.5 : 12, dt);
      const rowY = this.monitor.localY(POKER_VIEW.privateCardY);
      const turn = applyCardPeek(card, card.userData.reveal ** 0.85);
      card.rotation.x = turn - Math.PI / 2;
      card.position.y = rowY;
      card.position.z = 0.05 + Math.sin(turn) * 0.12;
    }
    this.monitor.sync(this.state, this.controls, this.inputBlocked, now);
    this.updateHand(now, dt);
    const phase = this.state?.phase || 'LOBBY',
      time =
        (now -
          (this.state?.receivedAt || now) +
          (this.state?.serverTime || 0) -
          (this.state?.phaseStartedAt || 0)) /
        1000;
    this.showLight.intensity = T.MathUtils.damp(this.showLight.intensity,
      isDealerPresentation(phase) ? 108 : phase === 'RESULT' ? 82 : 63, 3.2, dt);
    this.dealerRig?.presence(true);
    this.dealerRig?.update(
      phase === 'SHUFFLING'
        ? 'SHUFFLING'
        : phase === 'DEALING'
          ? 'DEALING'
          : phase === 'RESULT'
            ? 'RESULT'
            : 'WAITING',
      time,
      dt,
    );
    this.packet.forEach((p, i) => {
      p.visible = phase === 'SHUFFLING';
      p.position.x = (i ? 1 : -1) * (0.12 + Math.sin(time * 5) * 0.04);
      p.position.y = 1.1 + Math.sin(time * 6 + i) * 0.016;
      p.rotation.y = (i ? 1 : -1) * Math.sin(time * 3) * 0.15;
    });
    for (const r of this.cards.values()) {
      const delivery = this.state?.phase === 'DEALING' && r.dealIndex != null;
      const elapsed = delivery
        ? this.state.serverTime -
          this.state.phaseStartedAt +
          (now - this.state.receivedAt) -
          r.dealIndex * 650
        : now - r.time;
      r.mesh.visible = !delivery || elapsed >= 0;
      const t = T.MathUtils.clamp(elapsed / 650, 0, 1),
        ease = t * t * (3 - 2 * t);
      r.mesh.position.lerpVectors(new T.Vector3(0, 1.1, 0.95), r.target, ease);
    }
    if (!this.drawFrame(performance.now())) return;
    this.renderer.render(this.scene, this.camera);
    this.renderer.autoClear = false;
    this.renderer.clearDepth();
    this.renderer.render(this.handScene, this.camera);
    this.renderer.autoClear = true;
  };
  dispose() {
    this.stopGraphics?.();
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.observer.disconnect();
    const geo = new Set(),
      mats = new Set(),
      tex = new Set();
    for (const root of [this.scene, this.handScene])
      root.traverse((o) => {
        if (o.geometry) geo.add(o.geometry);
        for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) {
          mats.add(m);
          for (const v of Object.values(m)) if (v?.isTexture) tex.add(v);
        }
      });
    geo.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    tex.forEach((t) => t.dispose());
    this.environment.dispose();
    this.renderer.domElement.removeEventListener('pointerdown', this.pointerDown);
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
