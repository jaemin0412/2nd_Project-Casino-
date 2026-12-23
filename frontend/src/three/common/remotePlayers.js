// C:\Users\keduit\Desktop\2nd_Project(Casino)\2nd_Project(Casino)\frontend\src\three\common\remotePlayers.js
import * as THREE from 'three';
import { RemoteSkinAvatarController } from '../skins/RemoteSkinAvatarController.js';
import { createChatBubble } from './chatBubble.js';

const NICKNAME_HEIGHT_OFFSET = 2.08;

function createNicknameSprite(nickname) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
  ctx.beginPath();
  ctx.roundRect(40, 24, 432, 80, 24);
  ctx.fill();

  ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.font = 'bold 40px "Pretendard", "Malgun Gothic", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(nickname || 'Guest', canvas.width / 2, canvas.height / 2 + 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
  });

  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.25, 0.32, 1);
  return sprite;
}

function parseCoords(data = {}) {
  const pos = data.position || data;
  const x = Number(pos.x);
  const y = Number(pos.y);
  const z = Number(pos.z);
  const rotY = Number(data.rotationY ?? data.rotY);
  return {
    x: Number.isFinite(x) ? x : null,
    y: Number.isFinite(y) ? y : null,
    z: Number.isFinite(z) ? z : null,
    rotY: Number.isFinite(rotY) ? rotY : null,
  };
}

export class RemotePlayersManager {
  constructor(scene, initialRoomId = null) {
    this.scene = scene;
    this.localRoomId = initialRoomId;
    this.players = new Map();
  }

  upsertPlayer(data) {
    if (!data || !data.socketId) return;

    const coords = parseCoords(data);
    const existing = this.players.get(data.socketId);

    if (existing) {
      if (coords.x !== null) existing.targetPos.x = coords.x;
      if (coords.y !== null) existing.targetPos.y = coords.y;
      if (coords.z !== null) existing.targetPos.z = coords.z;
      if (coords.rotY !== null) existing.targetRotY = coords.rotY;

      if (data.nickname && data.nickname !== existing.nickname) {
        existing.nickname = data.nickname;
        this._replaceNicknameSprite(existing, data.nickname);
      }

      if (data.roomId && data.roomId !== existing.roomId) {
        existing.roomId = data.roomId;
        existing.container.visible = !this.localRoomId || existing.roomId === this.localRoomId;
        existing.currentPos.copy(existing.targetPos);
        existing.currentRotY = existing.targetRotY;
        existing.avatar?.syncTransform(existing.currentPos, existing.currentRotY);
        existing.labelSprite.position.set(
          existing.currentPos.x,
          existing.currentPos.y + NICKNAME_HEIGHT_OFFSET,
          existing.currentPos.z,
        );
      }
      if (data.avatarState !== undefined) existing.avatarState = data.avatarState;
      existing.avatar.setSnapshot(existing.avatarState, existing.container.visible);
      return;
    }

    const nickname = data.nickname || 'Guest';
    const startPos = new THREE.Vector3(coords.x ?? 0, coords.y ?? 0, coords.z ?? 0);
    const startRotY = coords.rotY ?? 0;

    // 방별 표시/숨김(visible)을 일괄 제어할 컨테이너 그룹
    const container = new THREE.Group();
    const roomId = data.roomId || this.localRoomId || 'lobby';
    container.visible = !this.localRoomId || roomId === this.localRoomId;
    this.scene.add(container);

    // 기존 3D 캐릭터 컨트롤러를 원격 유저용으로 생성 (3인칭 상시 표시)
    const avatar = new RemoteSkinAvatarController(container);
    avatar?.setMode('third');
    avatar.syncTransform(startPos, startRotY);
    avatar.setSnapshot(data.avatarState, container.visible);

    const labelSprite = createNicknameSprite(nickname);
    labelSprite.position.set(startPos.x, startPos.y + NICKNAME_HEIGHT_OFFSET, startPos.z);
    container.add(labelSprite);

    this.players.set(data.socketId, {
      container,
      avatar,
      avatarState: data.avatarState,
      labelSprite,
      roomId,
      nickname,
      currentPos: startPos.clone(),
      targetPos: startPos.clone(),
      currentRotY: startRotY,
      targetRotY: startRotY,
    });
  }

  _replaceNicknameSprite(player, newNickname) {
    if (player.labelSprite) {
      player.container.remove(player.labelSprite);
      if (player.labelSprite.material?.map) player.labelSprite.material.map.dispose();
      player.labelSprite.material?.dispose();
    }
    const nextSprite = createNicknameSprite(newNickname);
    nextSprite.position.set(
      player.currentPos.x,
      player.currentPos.y + player.avatar.labelHeight,
      player.currentPos.z,
    );
    player.container.add(nextSprite);
    player.labelSprite = nextSprite;
  }

  setCurrentRoom(roomId) {
    this.localRoomId = roomId;
    this.players.forEach((player) => {
      player.container.visible = player.roomId === this.localRoomId;
      player.avatar.setSnapshot(player.avatarState, player.container.visible);
    });
  }

  triggerPlayerAction(socketId, action, timeScale = 1.0, context) {
    const player = this.players.get(socketId);
    if (!player || !player.container.visible || !action) return;
    return player.avatar.triggerNetworkAction(action, timeScale, context);
  }
  
  showChatBubble(socketId, message) {
    const player = this.players.get(socketId);
    if (!player) return;

    if (player.chatBubble) {
      player.chatBubble.dispose();
      player.chatBubble = null;
    }

    const bubble = createChatBubble(message);
    if (!bubble) return;

    // 원점(0, 2.35, 0) 대신 상대 아바타의 현재 좌표 기준으로 배치
    bubble.sprite.position.set(
      player.currentPos.x,
      player.currentPos.y + player.avatar.labelHeight + .37,
      player.currentPos.z,
    );
    player.container.add(bubble.sprite);
    player.chatBubble = bubble;
  }

  removePlayer(socketId) {
    const player = this.players.get(socketId);
    if (!player) return;

    player.avatar?.dispose();
    if (player.labelSprite) {
      player.container.remove(player.labelSprite);
      if (player.labelSprite.material?.map) player.labelSprite.material.map.dispose();
      player.labelSprite.material?.dispose();
    }
    this.scene.remove(player.container);
    this.players.delete(socketId);

    player.chatBubble?.dispose();
  }

  update(delta = 0.016) {
    const dt = Math.min(Math.max(delta, 0.001), 0.1);
    const lerpAlpha = Math.min(1, dt * 12);

    this.players.forEach((player) => {

      if (player.chatBubble) {
        player.chatBubble.sprite.position.set(
          player.currentPos.x,
          player.currentPos.y + player.avatar.labelHeight + .37,
          player.currentPos.z,
        );
        if (!player.chatBubble.update(dt)) {
          player.chatBubble.dispose();
          player.chatBubble = null;
        }
      }

      const prevX = player.currentPos.x;
      const prevZ = player.currentPos.z;

      player.currentPos.lerp(player.targetPos, lerpAlpha);

      let diff = player.targetRotY - player.currentRotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.currentRotY += diff * lerpAlpha;

      // 이동 속도 기반으로 걷기·달리기 애니메이션 자동 판별
      const speed = Math.hypot(player.currentPos.x - prevX, player.currentPos.z - prevZ) / dt;
      const isMoving = speed > 0.25;
      const isRunning = speed > 4.6;

      player.avatar?.syncTransform(player.currentPos, player.currentRotY);
      player.avatar?.update(dt, {
        isMoving,
        isRunning,
        isSeated: false,
        seatPose: 'sit',
        isSwimming: false,
        isJumping: false,
        isClimbingStairs: false,
      });

      player.labelSprite.position.set(
        player.currentPos.x,
        player.currentPos.y + player.avatar.labelHeight,
        player.currentPos.z,
      );
    });
  }

  dispose() {
    Array.from(this.players.keys()).forEach((id) => this.removePlayer(id));
  }
}

export function createRemotePlayersManager(scene, initialRoomId = null) {
  return new RemotePlayersManager(scene, initialRoomId);
}