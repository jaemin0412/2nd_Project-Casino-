import { bindRendererSettings, createFrameGate } from '../../../settings/graphics.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HeadLook } from '../../common/tracking/headLook.js';
import { RightRig } from '../../common/tracking/rightHandRig.js';
import { DealerRig } from '../../common/DealerRig.js';
import { createPlayingCard, bendCard, disposeCard } from '../../common/cards/playingCard.js';
import { seatView, FOCUS, TABLE_RADIUS, TABLE_CENTER_Z, PLAYER_CARD_DISTANCE, cardRow, playerCardLayout } from './seatView.js';
import { OpponentMonitors } from './opponentMonitors.js';
import { PlayerMonitor } from './playerMonitor.js';
import { applyCardPeek } from './peekGeometry.js';
import { buildRoomShell } from '../../common/roomHelpers.js';
import { blackjackRoom } from '../../rooms/blackjack/room.js';
import { buildBlackjackPopupInterior, createBrandPopup } from '../../rooms/blackjack/brandPopup.js';

export class BlackjackScene {
  constructor(
    host,
    {
      onProgress = () => {},
      onHeadState = () => {},
      onBet,
      onConfirm,
      onUndo,
      onAction,
      onSelectChip,
      onGrip,
      onOpen,
      onCardClick,
      practice = false,
    } = {},
  ) {
    this.host = host;
    this.onProgress = onProgress;
    this.onHeadState = onHeadState;
    this.dead = false;
    this.cards = new Map();
    this.head = new HeadLook();
    this.peek = { handId: null, progress: 0, holding: false };
    this.viewYaw = 0;
    this.scene = new T.Scene();
    this.scene.background = new T.Color(blackjackRoom.theme.wallColor);
    this.camera = new T.PerspectiveCamera(60, 1, 0.03, 30);
    this.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    host.appendChild(this.renderer.domElement);
    const pmrem = new T.PMREMGenerator(this.renderer),
      room = new RoomEnvironment();
    this.environment = pmrem.fromScene(room, 0.04);
    this.scene.environment = this.environment.texture;
    this.scene.environmentIntensity = 0.65;
    room.dispose();
    pmrem.dispose();
    this.scene.add(new T.HemisphereLight(0xffefd7, 0x303f56, 0.9));
    const key = new T.DirectionalLight(0xffe4c4, 2.2);
    key.position.set(-1, 5, 4);
    this.scene.add(key);
    this.handScene = new T.Scene();
    this.handScene.add(new T.HemisphereLight(0xffefd7, 0x303f56, 0.9));
    this.handScene.add(key.clone());
    this.practice = practice;
    if (practice) {
      this.scene.background = new T.Color(0x14251f);
      this.renderer.domElement.style.pointerEvents = 'none';
    } else {
      const backdrop = new T.Group();
      buildRoomShell(backdrop, [], { ...blackjackRoom.size, ...blackjackRoom.theme });
      buildBlackjackPopupInterior(backdrop, { includeGuide: false });
      this.scene.add(backdrop);
      this.brandPopup = createBrandPopup(backdrop, this.camera);
    }
    this.buildTable();
    this.opponentMonitors = new OpponentMonitors(this.scene);
    this.monitor = new PlayerMonitor(this.scene, {
      onBet: (v) => {
        this.reachUntil = performance.now() + 420;
        onBet?.(v);
      },
      onConfirm,
      onUndo,
      onAction: (v) => {
        this.reachUntil = performance.now() + 420;
        onAction?.(v);
      },
      onSelectChip,
      onGrip,
      onOpen,
    });
    this.betAmount = 500;
    this.inputBlocked = false;
    this.reachUntil = 0;
    this.pointerMove = (e) => {
      const r = this.renderer.domElement.getBoundingClientRect(),
        ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - r.left) / r.width) * 2 - 1,
          (-(e.clientY - r.top) / r.height) * 2 + 1,
        ),
        this.camera,
      );
      const command = this.mouseReveal ? this.pickClosedCard(ray) : this.monitor.pick(ray);
      this.renderer.domElement.style.cursor = command ? 'pointer' : 'default';
      if (command && !this.mouseReveal) {
        const index = this.monitor.menu.findIndex(
          (c) =>
            c.kind === command.kind && c.value === command.value && c.action === command.action,
        );
        if (index >= 0) this.monitor.focus = index;
      }
    };
    this.renderer.domElement.addEventListener('pointermove', this.pointerMove);
    this.pointerDown = (e) => {
      if (e.button !== 0 || this.inputBlocked) return;
      const bounds = this.renderer.domElement.getBoundingClientRect(),
        ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - bounds.left) / bounds.width) * 2 - 1,
          (-(e.clientY - bounds.top) / bounds.height) * 2 + 1,
        ),
        this.camera,
      );
      if (this.mouseReveal) {
        if (this.pickClosedCard(ray)) onCardClick?.();
        return;
      }
      this.monitor.click(this.monitor.pick(ray));
    };
    this.renderer.domElement.addEventListener('pointerdown', this.pointerDown);
    this.rig = new RightRig();
    this.armExtension = new T.Mesh(
      new T.CylinderGeometry(0.045, 0.055, 1, 24),
      new T.MeshStandardMaterial({ color: 0x111619, roughness: 0.92 }),
    );
    this.armExtension.name = 'first-person-right-sleeve';
    this.armExtension.visible = false;
    this.armExtension.renderOrder = 30;
    this.armExtension.frustumCulled = false;
    this.handScene.add(this.armExtension);
    this.setSeat(3);
    this.resize = () => {
      const w = host.clientWidth || innerWidth,
        h = host.clientHeight || innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      const q = this.camera.quaternion.clone();
      this.camera.quaternion.copy(this.baseCamera);
      this.monitor.fit(this.camera);
      this.camera.quaternion.copy(q);
    };
    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(host);
    this.stopGraphics = bindRendererSettings(this.renderer, Math.min(devicePixelRatio || 1, 1.25), this.resize);
    this.drawFrame = createFrameGate();
    this.last = performance.now();
    this.tick(this.last);
  }
  buildTable() {
    const clothCanvas = document.createElement('canvas');
    clothCanvas.width = 2048;
    clothCanvas.height = 1536;
    const c = clothCanvas.getContext('2d'),
      gradient = c.createRadialGradient(1024, 700, 80, 1024, 700, 1000);
    gradient.addColorStop(0, '#17635b');
    gradient.addColorStop(0.65, '#10473f');
    gradient.addColorStop(1, '#082924');
    c.fillStyle = gradient;
    c.fillRect(0, 0, 2048, 1536);
    c.strokeStyle = 'rgba(225,191,116,.38)';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(1024, 768, 940, 675, 0, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = 'rgba(225,191,116,.16)';
    c.lineWidth = 2;
    for (let n = 1; n <= 6; n++) {
      const frame = seatView(n);
      const center = frame.point(0, PLAYER_CARD_DISTANCE, 1);
      const x = 1024 + center.x / TABLE_RADIUS.x * 1024;
      const y = 768 + (center.z - TABLE_CENTER_Z) / TABLE_RADIUS.z * 768;
      c.save();
      c.translate(x, y);
      c.rotate(-frame.yaw);
      c.beginPath();
      c.roundRect(-205, -58, 410, 116, 18);
      c.stroke();
      c.restore();
    }
    c.textAlign = 'center';
    c.fillStyle = '#cdb477';
    c.font = 'bold 77px Georgia';
    c.fillText('CASH-NO', 1024, 400);
    c.font = '32px Georgia';
    c.fillText('B L A C K J A C K   ·   P R I V A T E   C L U B', 1024, 458);
    c.fillStyle = 'rgba(234,217,169,.66)';
    c.font = '27px Georgia';
    c.fillText('BLACKJACK PAYS 3 : 2', 1024, 850);
    c.fillText('DEALER STANDS ON SOFT 17', 1024, 894);
    const texture = new T.CanvasTexture(clothCanvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 8;
    const cloth = new T.MeshStandardMaterial({
        map: texture,
        color: 0xffffff,
        roughness: 0.93,
        envMapIntensity: 0.3,
      }),
      black = new T.MeshStandardMaterial({ color: 0x12141a, roughness: 0.4, metalness: 0.4 }),
      gold = new T.MeshStandardMaterial({ color: 0xc5a46b, metalness: 0.7, roughness: 0.3 });
    const body = new T.Mesh(new T.CylinderGeometry(1, 1, 0.22, 96), black);
    body.scale.set(TABLE_RADIUS.x + 0.12, 1, TABLE_RADIUS.z + 0.13);
    body.position.set(0, 0.87, -0.25);
    this.scene.add(body);
    const felt = new T.Mesh(new T.CircleGeometry(1, 96), cloth);
    felt.rotation.x = -Math.PI / 2;
    felt.scale.set(TABLE_RADIUS.x, TABLE_RADIUS.z, 1);
    felt.position.set(0, 0.988, -0.25);
    this.scene.add(felt);
    const leatherRail = new T.Mesh(new T.TorusGeometry(1, 0.037, 12, 128), black);
    leatherRail.scale.set(TABLE_RADIUS.x + 0.08, TABLE_RADIUS.z + 0.07, 1);
    leatherRail.rotation.x = -Math.PI / 2;
    leatherRail.position.set(0, 1.015, -0.25);
    this.scene.add(leatherRail);
    for (const r of [1, 1.035]) {
      const ring = new T.Mesh(new T.TorusGeometry(r, 0.008, 6, 128), gold);
      ring.scale.set(TABLE_RADIUS.x + 0.02, TABLE_RADIUS.z + 0.02, 1);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, 0.993, -0.25);
      this.scene.add(ring);
    }
    const pod = new T.Mesh(new T.CylinderGeometry(0.43, 0.38, 0.58, 48), black);
    pod.position.set(0, 0.85, -1.5);
    this.scene.add(pod);
    const rim = new T.Mesh(new T.TorusGeometry(0.43, 0.018, 8, 48), gold);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 1.15, -1.5);
    this.scene.add(rim);
    this.people = new T.Group();
    this.people.name = 'blackjack-shared-participants';
    this.scene.add(this.people);
    this.chairs = [];
    for (let n = 1; !this.practice && n <= 6; n++) {
      const frame = seatView(n),
        chair = new T.Group();
      chair.position.set(frame.position.x, 0, frame.position.z);
      chair.rotation.y = frame.yaw;
      const seat = new T.Mesh(new T.BoxGeometry(0.57, 0.13, 0.5), black);
      seat.position.y = 0.54;
      chair.add(seat);
      const back = new T.Mesh(new T.BoxGeometry(0.6, 0.65, 0.1), black);
      back.position.set(0, 0.88, 0.27);
      chair.add(back);
      const leg = new T.Mesh(new T.CylinderGeometry(0.1, 0.26, 0.49, 16), gold);
      leg.position.y = 0.24;
      chair.add(leg);
      this.scene.add(chair);
      this.chairs.push(chair);
    }
    this.shuffleCards = [-1, 1].map((sign) => {
      const g = new T.Group();
      for (let i = 0; i < 4; i++) {
        const c = createPlayingCard('?');
        c.position.y = i * 0.005;
        g.add(c);
      }
      g.position.set(sign * 0.15, 1.13, -1.0);
      this.scene.add(g);
      return g;
    });
  }
  async start() {
    this.onProgress(10);
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    await Promise.all([
      (async () => {
        const gltf = await loader.loadAsync('/models/' + encodeURIComponent('딜러누나.glb'));
        if (this.dead) {
          this.disposeObject(gltf.scene);
          return;
        }
        const dealer = gltf.scene;
        dealer.updateMatrixWorld(true);
        const b = new T.Box3().setFromObject(dealer),
          height = b.max.y - b.min.y;
        dealer.scale.setScalar(0.94 / height);
        dealer.updateMatrixWorld(true);
        b.setFromObject(dealer);
        const center = b.getCenter(new T.Vector3());
        dealer.position.set(-center.x, 0.94 - b.min.y, -1.5 - center.z);
        dealer.name = 'blackjack-dealer';
        dealer.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = false;
            o.frustumCulled = false;
          }
        });
        this.scene.add(dealer);
        this.dealer = dealer;
        this.dealerRig = new DealerRig(dealer, (phase, elapsed) =>
          this.dealerTargets(phase, elapsed),
        );
        this.onProgress(65);
      })(),
      this.rig.load(this.handScene).then(() => {
        if (this.dead) {
          this.rig.dispose();
          return;
        }
        this.rig.root.scale.setScalar(0.55);
        this.rig.poses.point = this.rig.poses.pinch.map((q) => q.clone());
        for (const i of [5, 6, 7, 8]) this.rig.poses.point[i] = this.rig.rest[i].clone();
        this.rig.pose('relaxed', 1);
        this.setSeat(this.seat.number, true);
      }),
    ]);
    if (this.dead) return;
    await this.renderer.compileAsync(this.scene, this.camera);
    await this.renderer.compileAsync(this.handScene, this.camera);
    this.onProgress(100);
    this.ready = true;
  }
  dealerTargets(phase, time) {
    let left = new T.Vector3(-0.23, 1.13, -1.15),
      right = new T.Vector3(0.23, 1.13, -1.15);
    if (phase === 'SHUFFLING') {
      left.set(-0.13 - Math.sin(time * 6) * 0.04, 1.18 + Math.sin(time * 5) * 0.025, -1.02);
      right.set(0.13 + Math.sin(time * 6) * 0.04, 1.18 - Math.sin(time * 5) * 0.025, -1.02);
    } else if (this.dealEvent && performance.now() - this.dealEvent.time < 900) {
      const t = (performance.now() - this.dealEvent.time) / 900;
      right.set(0.55 * (1 - t), 1.1, -1.15 + t * 0.5);
    } else if (phase === 'DEALER') {
      right.set(0.13, 1.08, -0.55);
    }
    return { Left: left, Right: right };
  }
  setSeat(number, force = false) {
    if (this.seat?.number === number && !force) return;
    this.seat = seatView(number);
    this.camera.position.copy(this.seat.position);
    this.camera.lookAt(FOCUS);
    this.baseCamera = this.camera.quaternion.clone();
    this.frozenCamera = null;
    this.monitor?.setSeat(this.seat);
    this.monitor?.fit(this.camera);
    if (this.rig?.root) {
      const root = this.rig.root;
      root.position.set(0, 0, 0);
      root.quaternion
        .setFromAxisAngle(new T.Vector3(0, 1, 0), this.seat.yaw)
        .multiply(new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, -0.08)));
      this.rig.pose(this.rig.poses.point ? 'point' : 'pinch', 1);
      root.updateMatrixWorld(true);
      const finger = this.rig.bones[8]
        .getWorldPosition(new T.Vector3())
        .sub(this.rig.bones[0].getWorldPosition(new T.Vector3()))
        .normalize();
      const up = new T.Vector3(0, 1, 0).applyQuaternion(this.baseCamera);
      root.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(finger, up));
      root.updateMatrixWorld(true);
      const offset = this.rig.contact(true),
        point = this.seat.point(0.26, 0.76, 1.1);
      root.position.copy(point.sub(offset));
    }
  }
  sync(state) {
    if (this.dead) return;
    const old = this.state;
    this.state = state;
    if (state.mySeat) this.setSeat(state.mySeat);
    if (old?.roundId !== state.roundId) {
      for (const r of this.cards.values()) disposeCard(r.object);
      this.cards.clear();
      this.peek = { holding: false, progress: 0, handId: null };
    }
    this.syncPeople(state.participants || []);
    if (!this.practice) this.opponentMonitors.sync(state.participants || [], state.activeSeat, this.seat);
    const desired = [];
    for (const p of state.participants || [])
      for (const [handIndex, h] of (p.hands || []).entries())
        for (let i = 0; i < (h.dealtCount ?? h.cards.length); i++) {
          const frame = seatView(p.seatNo);
          const { position, scale } = playerCardLayout(
            frame, p.hands.length, handIndex, h.cards.length, i,
          );
          desired.push({
            key: h.id + '-' + i,
            code: h.cards[i] || (p.self && i === (h.peekIndex ?? 1) ? h.peekCard : null) || '?',
            shown: !!h.cards[i],
            handId: h.id,
            index: i,
            self: p.self,
            position,
            yaw: frame.yaw,
            scale,
          });
        }
    const dealerCount = (state.dealerCards || []).length;
    const dealerRow = cardRow(dealerCount, 2.4);
    for (let i = 0; i < (state.dealerDealtCount ?? dealerCount); i++)
      desired.push({
        key: 'dealer-' + i,
        code: state.dealerCards[i] || '?',
        shown: !!state.dealerCards[i],
        position: new T.Vector3((i - (dealerCount - 1) / 2) * dealerRow.spacing, 1.008, -0.6),
        scale: dealerRow.scale,
        yaw: 0,
        handId: 'dealer',
        index: i,
      });
    const keys = new Set(desired.map((r) => r.key));
    for (const [key, r] of this.cards)
      if (!keys.has(key)) {
        disposeCard(r.object);
        this.cards.delete(key);
      }
    for (const spec of desired) {
      let record = this.cards.get(spec.key);
      if (record && record.code !== spec.code) {
        disposeCard(record.card);
        record.card = createPlayingCard(spec.code);
        record.object.add(record.card);
        record.code = spec.code;
      }
      if (!record) {
        const object = new T.Group(),
          card = createPlayingCard(spec.code);
        object.add(card);
        this.scene.add(object);
        record = {
          ...spec,
          object,
          card,
          angle: 0,
          created: performance.now(),
          source: new T.Vector3(0.5, 1.05, -1.1),
        };
        object.position.copy(record.source);
        object.scale.setScalar(spec.scale || 1);
        this.cards.set(spec.key, record);
        this.dealEvent = { time: performance.now() };
      }
      Object.assign(record, {
        shown: spec.shown,
        position: spec.position,
        handId: spec.handId,
        self: spec.self,
        index: spec.index,
      });
      record.object.rotation.y = spec.yaw;
      record.scale = spec.scale || 1;

    }
  }
  syncPeople(people) {
    const signature = JSON.stringify(
      people.map((p) => [p.seatNo, p.nickname, p.self, p.connected]),
    );
    if (signature === this.peopleSignature) return;
    this.peopleSignature = signature;
    for (const o of [...this.people.children]) {
      this.disposeObject(o);
      this.people.remove(o);
    }
    for (const p of people) {
      if (p.self) continue;
      const frame = seatView(p.seatNo),
        avatar = new T.Group();
      avatar.position.set(frame.position.x, 0.1, frame.position.z);
      avatar.rotation.y = frame.yaw;
      const suit = new T.MeshStandardMaterial({ color: 0x232c3d, roughness: 0.85 }),
        skin = new T.MeshStandardMaterial({ color: 0xb99170, roughness: 0.9 }),
        body = new T.Mesh(new T.CapsuleGeometry(0.16, 0.29, 4, 8), suit);
      body.position.y = 0.82;
      avatar.add(body);
      const head = new T.Mesh(new T.SphereGeometry(0.105, 12, 10), skin);
      head.position.y = 1.17;
      avatar.add(head);
      this.people.add(avatar);
    }
  }
  menuMove(direction) {
    this.monitor.move(direction);
  }
  menuUndo() {
    if (!this.inputBlocked) this.monitor.callbacks.onUndo?.();
  }
  menuSelect() {
    this.monitor.select();
  }
  menuContext() {
    return [
      this.state?.roundId,
      this.state?.phase,
      this.state?.activeHandId,
      this.monitor.canOpen,
    ].join('/');
  }
  menuRepeatable() {
    return this.monitor.focused()?.kind === 'unit';
  }
  setBetAmount(value) {
    this.betAmount = value;
  }
  setInputBlocked(value) {
    this.inputBlocked = value;
  }
  setMouseReveal(enabled) {
    this.mouseReveal = enabled;
    if (enabled) this.monitor.root.visible = false;
    this.renderer.domElement.style.cursor = 'default';
  }
  closedPlayerCard() {
    return [...this.cards.values()].find(r => r.self && !r.shown &&
      this.state?.myHands?.some(h => h.id === r.handId && h.canOpen && (h.peekIndex ?? 1) === r.index));
  }
  pickClosedCard(ray) {
    const record = this.closedPlayerCard();
    return record && ray.intersectObject(record.object, true).length > 0;
  }
  setPeek(value) {
    const was = this.peek.holding;
    this.peek = { ...value };
    if (value.holding && !was) this.frozenCamera = this.camera.quaternion.clone();
    if (!value.holding) this.frozenCamera = null;
  }
  faceFrame(data) {
    if (data.faceSampled && performance.now() - data.timestamp < 1000) {
      this.head.frame(data.face, performance.now(), data.headPose);
      this.onHeadState({ calibrated: this.head.calibrated, present: !!data.face });
    }
  }
  setHead({ enabled, gain, reverse }) {
    Object.assign(this.head, { enabled, gain, reverse });
  }
  calibrate() {
    this.head.calibrate();
    this.viewYaw = 0;
    this.onHeadState({ calibrated: false });
  }
  lookSide(side) {
    this.viewYaw = side ? -Math.sign(side) * 1.15 : 0;
  }
  tick = (now) => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.1, (now - this.last) / 1000);
    if (dt < 0.016) return;
    this.last = now;
    if (document.hidden) return;
    const look = this.head.update(dt),
      target = this.baseCamera
        .clone()
        .multiply(
          new T.Quaternion().setFromEuler(
            new T.Euler(look.pitch, this.viewYaw || look.yaw, 0, 'YXZ'),
          ),
        );
    const lookTarget = this.frozenCamera || target;
    if (this.camera.quaternion.angleTo(lookTarget) > dt * 1.8)
      this.camera.quaternion.rotateTowards(lookTarget, dt * 1.8);
    else this.camera.quaternion.slerp(lookTarget, 1 - Math.exp(-dt * 12));
    const phase = this.state?.phase || 'WAITING',
      elapsed = this.state
        ? (this.state.serverTime -
            this.state.phaseStartedAt +
            now -
            (this.state.receivedAt || now)) /
          1000
        : 0;
    this.dealerRig?.presence(true);
    this.dealerRig?.update(phase, elapsed, dt);
    if (this.state?.activeSeat && this.dealerRig?.head) {
      const active = seatView(this.state.activeSeat);
      this.dealerRig.pose(
        this.dealerRig.head,
        0.05,
        Math.atan2(active.position.x, 3) * 0.25,
        0,
        1 - Math.exp(-dt * 4),
      );
    }
    this.shuffleCards.forEach((packet, i) => {
      packet.visible = phase === 'SHUFFLING';
      if (packet.visible) {
        packet.position.x = (i ? 1 : -1) * (0.1 + 0.06 * Math.sin(elapsed * 2));
        packet.position.y = 1.13 + Math.sin(elapsed * 6 + i) * 0.012;
        packet.rotation.y = (i ? 1 : -1) * 0.18 * Math.sin(elapsed * 2);
      }
    });
    for (const r of this.cards.values()) {
      const t = T.MathUtils.clamp((now - r.created) / 600, 0, 1),
        smooth = t * t * (3 - 2 * t);
      if (t < 1) {
        r.object.position.lerpVectors(r.source, r.position, smooth);
        r.object.position.y += Math.sin(t * Math.PI) * 0.025;
      } else {
        r.object.position.lerp(r.position, 1 - Math.exp(-dt * 15));
      }
      r.object.scale.setScalar(T.MathUtils.lerp(r.object.scale.x, r.scale, 1 - Math.exp(-dt * 15)));
      const peeking = r.self && r.index === this.peek.index && r.handId === this.peek.handId && !r.shown,
        progress = peeking ? this.peek.progress : r.shown ? 1 : 0,
        targetAngle = progress * Math.PI;
      r.angle += (targetAngle - r.angle) * (1 - Math.exp(-dt * (peeking ? 20 : 9)));
      if (peeking) {
        r.peekProgress =
          (r.peekProgress || 0) + (progress - (r.peekProgress || 0)) * (1 - Math.exp(-dt * 20));
        r.angle = applyCardPeek(r.card, r.peekProgress);
      } else {
        r.card.rotation.x = Math.PI - r.angle;
        r.card.position.y = Math.sin(r.angle) * 0.21;
        r.card.children[0].userData.peekKey = undefined;
        bendCard(r.card, Math.sin(r.angle) * 0.01);
      }
    }
    if (this.rig.root) {
      const visible = !!this.ready && ['BETTING', 'PLAYER_TURNS'].includes(phase);
      this.rig.root.visible = visible;
      this.armExtension.visible = visible;
      const ownClosed = this.closedPlayerCard();
      const focused = this.monitor.focused();
      const touchingCard = ownClosed && this.peek.holding;
      this.rig.pose(
        touchingCard ? 'pinch' : now < this.reachUntil ? 'point' : 'relaxed',
        1 - Math.exp(-dt * 12),
      );
      if (visible) {
        this.camera.updateMatrixWorld(true);
        const anchor = new T.Vector3(0.82, -1.35, 0.5).unproject(this.camera);
        const direction = anchor.clone().sub(this.camera.position).normalize();
        anchor.copy(this.camera.position).addScaledVector(direction, 0.72);
        const restingPoint = new T.Vector3(0.72, -0.9, 0.5).unproject(this.camera);
        const restDirection = restingPoint.clone().sub(this.camera.position).normalize();
        restingPoint.copy(this.camera.position).addScaledVector(restDirection, 0.72);
        const target = touchingCard
          ? ownClosed.position
              .clone()
              .addScaledVector(this.seat.right, 0.105 * ownClosed.scale)
              .add(new T.Vector3(0, 0.035, 0))
          : now < this.reachUntil && focused
            ? this.monitor.point(focused.x, focused.y)
            : restingPoint;
        target.addScaledVector(this.camera.position.clone().sub(target).normalize(), 0.045);
        this.rig.root.updateMatrixWorld(true);
        const finger = this.rig.bones[8]
          .getWorldPosition(new T.Vector3())
          .sub(this.rig.bones[0].getWorldPosition(new T.Vector3()))
          .normalize();
        const axis = target.clone().sub(anchor).normalize();
        const q = new T.Quaternion()
          .setFromUnitVectors(finger, axis)
          .multiply(this.rig.root.quaternion);
        this.rig.root.quaternion.slerp(q, 1 - Math.exp(-dt * 8));
        this.rig.root.updateMatrixWorld(true);
        const contact = touchingCard
          ? this.rig.contact(true)
          : this.rig.bones[8].getWorldPosition(new T.Vector3());
        this.rig.root.position.addScaledVector(target.clone().sub(contact), 1 - Math.exp(-dt * 10));
        this.rig.root.updateMatrixWorld(true);
        const forearm = this.rig.root.getObjectByName('forearm_R');
        const cut = forearm.localToWorld(new T.Vector3(0, -0.51, 0));
        const end = cut.clone().addScaledVector(target.clone().sub(cut).normalize(), 0.15);
        const span = end.clone().sub(anchor);
        this.armExtension.position.copy(anchor).add(end).multiplyScalar(0.5);
        this.armExtension.scale.set(1, span.length(), 1);
        this.armExtension.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), span.normalize());
        this.handResting = !touchingCard && now >= this.reachUntil;
        this.handTouchingCard = !!touchingCard;
        this.armAnchor = anchor;
        this.armCut = end;
      }
    }
    if (!this.practice && !this.mouseReveal) this.monitor.sync(this.state, this.betAmount, this.inputBlocked, now);
    else this.monitor.root.visible = false;
    this.camera.updateMatrixWorld();
    this.brandPopup?.update(dt);
    if (!this.drawFrame(performance.now())) return;
    this.renderer.render(this.scene, this.camera);
    this.renderer.autoClear = false;
    this.renderer.clearDepth();
    this.renderer.render(this.handScene, this.camera);
    this.renderer.autoClear = true;
  };
  disposeObject(root) {
    const geometries = new Set(),
      materials = new Set(),
      maps = new Set();
    root.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) {
        materials.add(m);
        for (const v of Object.values(m)) if (v?.isTexture) maps.add(v);
      }
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    maps.forEach((m) => {
      m.dispose();
      m.source?.data?.close?.();
    });
  }
  dispose() {
    this.stopGraphics?.();
    if (this.dead) return;
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.observer.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this.pointerDown);
    this.renderer.domElement.removeEventListener('pointermove', this.pointerMove);
    this.brandPopup?.dispose();
    this.disposeObject(this.scene);
    this.disposeObject(this.handScene);
    this.environment.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
