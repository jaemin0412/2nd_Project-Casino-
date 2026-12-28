<template>
  <div ref="containerRef" class="casino-container">
    <div v-if="loadingProgress < 100" class="loading-overlay">
      {{ loadingLabel }} ({{ loadingProgress }}%)
    </div>
    <div class="stair-fade-overlay" :style="{ opacity: stairFadeOpacity }"></div>
    <div class="transition-overlay" :class="{ active: isTransitioning }">
      <span>{{ transitionLabel }}</span>
    </div>
    <div v-if="currentZoneBanner" class="zone-banner">
      {{ currentZoneBanner }}
    </div>
    <div v-if="!isThirdPersonView" class="crosshair"></div>
    <button v-if="isLoggedIn && !hidePlayerHud && !isOverlayOpen" class="inventory-shortcut" @click.stop="openSecretInventory"><kbd>I</kbd> {{ t('inventory') }}</button>
  </div>

  <RoomLoadingView
    v-if="roomTransitionAd"
    :key="roomTransitionAd.id"
    :room-id="roomTransitionAd.roomId"
    :label="loadingLabel"
    :progress="loadingProgress"
    :ready="roomTransitionAd.ready"
    @complete="finishRoomTransitionAd"
  />

  <CasinoHudOverlay
    :hide-player-hud="hidePlayerHud"
    :is-logged-in="isLoggedIn"
    :hud-profile="hudProfile"
    :hud-loading="hudLoading"
    :hud-error="hudError"
    :hud-notice="hudNotice"
    :chip-delta="chipDelta"
    :is-vip-user="isVipUser"
    :hud-border-style="hudBorderStyle"
    :vip-badge-style="vipBadgeStyle"
    :is-login-modal-open="isLoginModalOpen"
    :login-form="loginForm"
    :login-submitting="loginSubmitting"
    :login-error="loginError"
    :seated-zone="seatedZone"
    :nearby-zone="nearbyZone"
    :is-overlay-open="isOverlayOpen"
    @daily-bonus="handleDailyBonus"
    @open-login="openLoginModal"
    @close-login="closeLoginModal"
    @submit-login="handleLogin"
    @refresh-hud="refreshHud"
    @stand-up="standUpFromSeat"
    @interact="handleInteract"
  />
  <PokerGuideDialog v-if="showPokerGuide" @close="closePokerGuide" />
  <SkinWardrobe v-if="showSkinWardrobe" :items="skinShop.items.value" :balance="skinShop.balance.value"
    :busy="skinShop.busy.value" :error="skinShop.error.value" :equipped-code="skinShop.equippedCode.value"
    @purchase="skinShop.purchase" @equip="skinShop.equip" @unequip="skinShop.unequip" @close="closeSkinWardrobe"/>
  <SecretInventory v-if="showSecretInventory" :state="secretInventory.state.value" :busy="secretInventory.busy.value"
    :error="secretInventory.error.value" :skins="skinShop.items.value.filter(item => item.inventoryId)"
    @close="closeSecretInventory" @refresh="secretInventory.refresh" @craft="secretInventory.craft" />
  <GClassTestDrive v-if="showTestDrive" @close="closeTestDrive" />
  <Teleport to="body">
    <dialog ref="elevatorConfirm" class="elevator-confirm" @cancel.prevent="cancelElevatorExit" @keydown.stop>
      <h2>로그아웃하시겠습니까?</h2>
      <p>엘리베이터를 타고 로그인 화면으로 돌아갑니다.</p>
      <footer><button autofocus type="button" @click="cancelElevatorExit">취소</button>
      <button type="button" @click="startElevatorExit">로그아웃</button></footer>
    </dialog>
    <div v-if="elevatorDeparting" class="elevator-fade" :style="{ opacity: elevatorFade }" aria-hidden="true"></div>
  </Teleport>
  <ChatOverlay
    v-if="chatSocket"
    :socket="chatSocket"
    :nickname="currentNickname"
    :room-id="currentRoomId"
    @typing-change="handleTypingChange"
  />
</template>

<script setup>
import { ref, shallowRef, computed, watch, onMounted, onUnmounted } from 'vue';
import { preferences } from '../settings/preferences.js';
import { bindRendererSettings, createFrameGate } from '../settings/graphics.js';
import { updateDecorationVisibility } from '../settings/decoration.js';
import { activeMenu } from '../settings/inputProtection.js';
import { t } from '../settings/i18n.js';
import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ROOMS, DEFAULT_ROOM_ID } from '../three/rooms';
import { disposeRoomGroup } from '../three/common/roomHelpers';
import { createRoomGuideDialog, getRoomGuideOptions } from '../three/common/roomGuideDisplay.js';
import { gameRoomGuides } from '../three/common/gameRoomGuides.js';
import { interactionAimDistance } from '../three/common/interactionAim.js';
import { prepareRoomScene } from '../three/common/prepareRoomScene.js';
import RoomLoadingView from '../views/RoomLoadingView.vue';
import { shouldShowRoomAd } from '../config/roomAdPolicy.js';
import GClassTestDrive from './entrance/GClassTestDrive.vue';
import { ELEVATOR_SPAWN_Z, ELEVATOR_THRESHOLD } from '../three/rooms/entrance/rooftopElevator.js';
import { clearRoomModelCache } from '../three/common/modelLoader';
import { updateRoomNpcs } from '../three/common/npcMotion.js';
import { resolvePlayerCollision } from '../three/common/collision.js';
import { createPostProcessing } from '../three/common/graphicsEnhance.js';
import { useCasinoHud } from '../composables/useCasinoHud.js';
import CasinoHudOverlay from './CasinoHudOverlay.vue';
import PokerGuideDialog from './games/poker/PokerGuideDialog.vue';
import { HeadLook } from '../three/common/tracking/headLook.js';
import { SkinAvatarController } from '../three/skins/SkinAvatarController.js';
import { CombatAudio } from '../three/skins/combat/CombatAudio.js';
import { RemoteSkillEffects, IRONMAN_TRANSFORM_ACTIONS } from '../three/skins/combat/RemoteSkillEffects.js';
import { createAvatarSnapshot } from '../three/skins/avatarSnapshot.js';
import { SPECIAL_ACTIONS, isUltimate } from '../three/skins/combat/UltimateController.js';
import { receiveHulkScream, constrainHulkBody } from '../three/skins/hulk/hulkMovement.js';
import { addSkinWardrobe, wardrobeZone } from '../three/skins/wardrobeDisplay.js';
import { useSkinShop } from '../composables/skins/useSkinShop.js';
import SkinWardrobe from './skins/SkinWardrobe.vue';
import SecretInventory from './secret/SecretInventory.vue';
import { useSecretInventory } from '../composables/secret/useSecretInventory.js';
import { useRoomMusic } from '../composables/useRoomMusic.js';
import { playNpcVoice, stopNpcVoice } from '../utils/npcVoice.js';
import { io } from 'socket.io-client';
import { createRemotePlayersManager } from '../three/common/remotePlayers.js';
import ChatOverlay from './ChatOverlay.vue';
import { createChatBubble } from '../three/common/chatBubble.js';
import { createVendingPurchase } from '../three/common/vendingPurchase.js';

const props = defineProps({ restoreView: Object, hidePlayerHud: Boolean });
const emit = defineEmits(['open-game', 'hud-updated', 'photowall-open', 'photowall-close', 'elevator-logout', 'room-changed', 'skin-changed']);

const {
  isLoggedIn,
  hudProfile,
  hudLoading,
  hudError,
  hudNotice,
  chipDelta,
  isLoginModalOpen,
  loginForm,
  loginSubmitting,
  loginError,
  isVipUser,
  hudBorderStyle,
  vipBadgeStyle,
  showHudNotice,
  refreshHud,
  onExternalHudSync,
  handleLogin,
  handleDailyBonus,
  startVipRankingSync,
  stopVipRankingSync,
  cleanupHudTimers,
} = useCasinoHud(emit);

let sceneDisposed = false;
let clearCacheOnExit = false;

const stairFadeOpacity = ref(0);
const containerRef = ref(null);
const loadingProgress = ref(0);
const loadingLabel = ref('카지노 에셋 로딩 중...');
const isTransitioning = ref(false);
const musicRoomId = ref(null);
const showTestDrive = ref(false);
const { setRoomMusic, duckMusic, updateListenerPosition } = useRoomMusic();

watch([musicRoomId, isTransitioning, showTestDrive], ([roomId, transitioning, testDrive]) => {
  setRoomMusic(transitioning || testDrive ? null : roomId);
}, { flush: 'sync' });
const transitionLabel = ref('');
const nearbyZone = ref(null);
const seatedZone = ref(null);
const isGameModalOpen = ref(false);
const currentZoneBanner = ref('MAIN LOBBY');
const isThirdPersonView = ref(false);
const showPokerGuide = ref(false);
const showSecretInventory = ref(false);
const secretInventory = useSecretInventory();
function closeSecretInventory() {
  showSecretInventory.value = false;
  resetMoveState();
}
function openSecretInventory() {
  if (!isLoggedIn.value) { openLoginModal(); return; }
  resetMoveState();
  playerAvatar?.stopFlight();
  controls?.unlock();
  showSecretInventory.value = true;
  void secretInventory.refresh();
  void skinShop.refresh();
}
const showSkinWardrobe = ref(false);
const skinShop = useSkinShop(balance => onExternalHudSync({ detail: { chipBalance: balance } }));
function openSkinWardrobe() {
  if (!isLoggedIn.value) { openLoginModal(); return; }
  resetMoveState();
  playerAvatar?.stopFlight();
  controls?.unlock();
  showSkinWardrobe.value = true;
  void skinShop.refresh();
}
function closeSkinWardrobe() {
  showSkinWardrobe.value = false;
  resetMoveState();
}

const elevatorConfirm = ref(null);
const elevatorPromptOpen = ref(false), elevatorDeparting = ref(false), elevatorFade = ref(0);
let elevatorDepartureTime = 0;
const elevatorStart = new THREE.Vector3();
const elevatorWalkTo = new THREE.Vector3();
function cancelElevatorExit() {
  elevatorConfirm.value?.close();
  elevatorPromptOpen.value = false;
  resetMoveState();
}
function startElevatorExit() {
  if (elevatorDeparting.value || !currentRoomRuntime?.setElevatorDepartureTime) return;
  cancelElevatorExit();
  exitThirdPerson();
  elevatorStart.copy(playerEyePos);
  elevatorDepartureTime = 0;
  elevatorDeparting.value = true;
  playerAvatar?.setMode('third');
}
function updateElevatorExit(delta) {
  if (!elevatorDeparting.value || elevatorDepartureTime >= 5.65) return;
  elevatorDepartureTime = Math.min(5.65, elevatorDepartureTime + delta);
  const time = elevatorDepartureTime;
  currentRoomRuntime?.setElevatorDepartureTime?.(time);
  const walk = THREE.MathUtils.smoothstep(time, .6, 3.15);
  elevatorWalkTo.set(0, EYE_HEIGHT, ELEVATOR_SPAWN_Z);
  playerEyePos.lerpVectors(elevatorStart, elevatorWalkTo, walk);
  camera.position.set(.74 * (1 - walk), 2.38, ELEVATOR_THRESHOLD - 2.67 + .35 * walk);
  camera.lookAt(0, 1.55, ELEVATOR_THRESHOLD + .78);
  elevatorFade.value = THREE.MathUtils.smoothstep(time, 4.7, 5.55);
  if (time >= 5.65) emit('elevator-logout');
}
function closeTestDrive() {
  showTestDrive.value = false;
  resumeWalk();
}
function closePokerGuide() {
  showPokerGuide.value = false;
  resetMoveState();
}

const lobbyGameGuideOpen = ref(false);
let lobbyGameGuide;

function closeLobbyGameGuide() {
  lobbyGameGuide?.dispose();
  lobbyGameGuide = undefined;
  lobbyGameGuideOpen.value = false;
}

function openLobbyGameGuide(roomId) {
  const guide = gameRoomGuides[roomId];
  if (!guide || isOverlayOpen.value) return;
  lobbyGameGuide = createRoomGuideDialog(guide, {
    ...getRoomGuideOptions(ROOMS[roomId]),
    onClose: closeLobbyGameGuide,
  });
  if (!lobbyGameGuide.open()) {
    closeLobbyGameGuide();
    return;
  }
  lobbyGameGuideOpen.value = true;
  resetMoveState();
  playNpcVoice(roomId);
}

const isOverlayOpen = computed(
  () =>
    Boolean(activeMenu.value) || lobbyGameGuideOpen.value || showPokerGuide.value || showSkinWardrobe.value || showSecretInventory.value ||
    elevatorPromptOpen.value || elevatorDeparting.value ||
    isGameModalOpen.value ||
    isLoginModalOpen.value ||
    isTransitioning.value,
);

// 자유 시점 상태 (Alt 키 홀드 시 캐릭터 회전 고정 + 카메라 궤도 회전)
const isFreeLookActive = ref(false);
let freeLookYaw = 0;
let freeLookPitch = 0.12;
let lockedAvatarYaw = 0;
const freeLookTarget = new THREE.Vector3();

let scene, camera, renderer, controls, animationId;
let postFx = null;
let stopGraphics;
const drawFrame = createFrameGate();
watch(() => preferences.value.hideDecoration, hidden => {
  updateDecorationVisibility(currentRoomGroup, currentRoom?.id, hidden);
});
watch(activeMenu, menu => {
  if (!menu) return;
  resetMoveState();
  isFreeLookActive.value = false;
  playerAvatar?.handleKeyUp('Space');
  playerAvatar?.handleKeyUp('KeyC');
}, { flush: 'sync' });
let currentRoom = null;
let currentRoomGroup = null;
let currentRoomRuntime = null;
let rouletteView = null;
const rouletteHead = new HeadLook({
  sampleWindow: 3, yawOn: .074, yawOff: .05, pitchOn: .065, pitchOff: .045, responseScale: .68,
});
const slotHead = new HeadLook();
const rouletteRotation = new THREE.Euler(0, 0, 0, 'YXZ');
const rouletteOffset = new THREE.Quaternion();
let roomLoadSeq = 0;
let lastWelcomeRoomId = props.restoreView?.roomId ?? null;

function playRoomWelcome() {
  const roomId = currentRoom?.id;
  if (!roomId || roomId === lastWelcomeRoomId) return;

  lastWelcomeRoomId = roomId;
  playNpcVoice(roomId, { retryOnInput: true });
}
const roomTransitionAd = ref(null);

function finishRoomTransitionAd() {
  const ad = roomTransitionAd.value;
  if (ad?.id !== roomLoadSeq || !ad.ready) return;
  roomTransitionAd.value = null;
  isTransitioning.value = false;
  playRoomWelcome();
}
let playerAvatar = null;
let localChatBubble = null;

const showLocalChatBubble = (message) => {
  localChatBubble?.dispose();
  localChatBubble = createChatBubble(message);
  if (localChatBubble && scene) {
    localChatBubble.sprite.visible = isThirdPerson;
    scene.add(localChatBubble.sprite);
  }
};
let lobbySocket = null;
const chatSocket = shallowRef(null);
const currentRoomId = ref(DEFAULT_ROOM_ID);
const currentNickname = computed(() => hudProfile.value?.nickname || 'Guest');

let remotePlayers = null;
let combatAudio=null,remoteSkillEffects=null,combatShake=null;
const hulkKnockback = new THREE.Vector3();
let lastSocketSyncTime = 0;
const lastSentSocketState = { roomId: '', nickname: '', x: NaN, y: NaN, z: NaN, rotY: NaN, avatarKey: '' };
let avatarMotion = {};
let isThirdPerson = false;
let roomColliders = null;

let walkableMeshes = [];
let roomNpcs = [];

const EYE_HEIGHT = 1.7;
const GRAVITY = 38.0;
const JUMP_FORCE = 9.5;
const MOVE_SPEED = 7.2;
const THIRD_PERSON_DIST = 3.2;
const THIRD_PERSON_HEIGHT_OFFSET = 0.65;

let velocityY = 0;
let isGrounded = true;

const WALK_SPEED = 3.4;
const SWIM_SPEED = 2.4;
const RUN_SPEED = 6.5;
const SEAT_AVATAR_EYE_OFFSET = 1.48;
const STAIR_SPEED = 2.6;
let lastGroundY = 0;
let climbHoldTimer = 0;

const moveState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  sprint: false,
};

const resetMoveState = () => {
  moveState.forward = false;
  moveState.backward = false;
  moveState.left = false;
  moveState.right = false;
  moveState.sprint = false;
};
const raycaster = new THREE.Raycaster();
const downDir = new THREE.Vector3(0, -1, 0);
const camDir = new THREE.Vector3();
const clock = new THREE.Clock();
const savedStandPos = new THREE.Vector3();
const seatTargetPos = new THREE.Vector3();
const playerEyePos = new THREE.Vector3();
const feetPosVec = new THREE.Vector3();
const desiredCamPos = new THREE.Vector3();

const getCameraYaw = () => {
  if (!camera) return 0;
  camera.getWorldDirection(camDir);
  camDir.y = 0;
  if (camDir.lengthSq() < 0.0001) return 0;
  camDir.normalize();
  return Math.atan2(-camDir.x, -camDir.z);
};

const enterThirdPerson = () => {
  if (isThirdPerson || !camera) return;
  if (!seatedZone.value) {
    playerEyePos.copy(camera.position);
  } else {
    playerEyePos.copy(seatTargetPos);
  }
  isThirdPerson = true;
  isThirdPersonView.value = true;
  playerAvatar?.setMode('third');
};

const exitThirdPerson = () => {
  if (!isThirdPerson) return;
  isThirdPerson = false;
  isThirdPersonView.value = false;
  playerAvatar?.setMode('first');
  if (camera && !seatedZone.value) {
    camera.position.copy(playerEyePos);
  }
};

const openLoginModal = () => {
  loginError.value = '';
  isFreeLookActive.value = false;
  exitThirdPerson();
  isLoginModalOpen.value = true;
  resetMoveState();
  controls?.unlock();
};

const closeLoginModal = () => {
  isLoginModalOpen.value = false;
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const loadRoom = async (roomId, { fromRoomId = null, useFade = true, introArrival = false, openOnArrival = false } = {}) => {
  const nextRoom = ROOMS[roomId] || ROOMS[DEFAULT_ROOM_ID];
  if (!nextRoom || !scene || !camera) return;
  if (nextRoom.secretKey) {
    const beforeAccess = roomLoadSeq;
    const allowed = await secretInventory.authorize(nextRoom.secretKey);
    if (beforeAccess !== roomLoadSeq) return;
    if (!allowed) {
      showHudNotice('비밀방 열쇠가 필요합니다. I 키로 인벤토리를 확인하세요.');
      if (!currentRoom) return loadRoom(DEFAULT_ROOM_ID, { useFade: false, introArrival: true });
      return;
    }
  }
  stopNpcVoice();
  playerAvatar?.stopFlight();
  isFreeLookActive.value = false;
  const mySeq = ++roomLoadSeq;
  remoteSkillEffects?.clear();
  combatAudio?.stop();
  combatShake?.cancel();
  hulkKnockback.set(0,0,0);
  const keepThirdPerson = isThirdPerson;
  resetMoveState();
  nearbyZone.value = null;
  stairFadeOpacity.value = 0;
  loadingLabel.value = nextRoom.bannerName + ' 로딩 중...';
  loadingProgress.value = 0;
  isTransitioning.value = useFade;

  const showRoomAds = import.meta.env.VITE_ROOM_TRANSITION_ADS !== 'false';

  const enteringMainLobby = fromRoomId === 'entrance-room' && nextRoom.id === 'lobby-room';
  roomTransitionAd.value = showRoomAds && useFade && fromRoomId && fromRoomId !== nextRoom.id && !enteringMainLobby && !nextRoom.secretKey && !ROOMS[fromRoomId]?.secretKey && shouldShowRoomAd()
    ? { id: mySeq, roomId: nextRoom.id, ready: false }
    : null;

  if (useFade) {
    transitionLabel.value = nextRoom.bannerName;
    if (roomTransitionAd.value) controls?.unlock();
    await wait(220);
    if (mySeq !== roomLoadSeq) return;
  }

  let prepared;
  let runtime;
  try {
    prepared = await prepareRoomScene(nextRoom, renderer, (progress) => {
      if (mySeq === roomLoadSeq) loadingProgress.value = Math.min(99, progress);
    });
    if (mySeq !== roomLoadSeq) {
      disposeRoomGroup(prepared.group);
      return;
    }
    if (nextRoom.id === 'lobby-room') addSkinWardrobe(prepared.group, prepared.colliders);
    runtime = nextRoom.createRuntime?.({ group: prepared.group, camera, colliders: prepared.colliders, introArrival, openOnArrival, secretInventory, skinShop, showNotice: showHudNotice }) || null;
  } catch (error) {
    if (prepared) disposeRoomGroup(prepared.group);
    if (mySeq === roomLoadSeq) {
      loadingProgress.value = 100;
      roomTransitionAd.value = null;
      isTransitioning.value = false;
      showHudNotice('방을 불러오지 못했습니다. 다시 시도해 주세요.');
    }
    console.warn('Room preparation failed', error);
    return;
  }

  currentRoomRuntime?.dispose();
  if (currentRoomGroup) {
    scene.remove(currentRoomGroup);
    disposeRoomGroup(currentRoomGroup);
  }

  seatedZone.value = null;
  scene.add(prepared.group);
  currentRoomGroup = prepared.group;
  currentRoom = nextRoom;
  updateDecorationVisibility(currentRoomGroup, currentRoom.id, preferences.value.hideDecoration);
  emit('room-changed', currentRoom.id);
  musicRoomId.value = nextRoom.id;
  currentRoomRuntime = runtime;
  walkableMeshes = prepared.walkable;
  roomNpcs = prepared.npcs;
  roomColliders = prepared.colliders;
  currentZoneBanner.value = nextRoom.bannerName;
  currentRoomId.value = nextRoom.id;
  remotePlayers?.setCurrentRoom(nextRoom.id);

  if (nextRoom.id === 'vip-lounge-room') {
    startVipRankingSync(currentRoomGroup);
  } else {
    stopVipRankingSync();
  }

  const returnOverride = fromRoomId ? nextRoom.returnSpawns?.[fromRoomId] : null;
  const spawnPos = returnOverride?.pos || nextRoom.spawnPos || [0, EYE_HEIGHT, 4];
  const spawnLookAt = returnOverride?.lookAt || (introArrival && nextRoom.introLookAt)
    || nextRoom.spawnLookAt || [0, 1.5, 0];

  camera.position.set(...spawnPos);
  camera.lookAt(...spawnLookAt);
  playerEyePos.copy(camera.position);
  feetPosVec.set(playerEyePos.x, Math.max(0, playerEyePos.y - EYE_HEIGHT), playerEyePos.z);
  playerAvatar?.syncTransform(feetPosVec, getCameraYaw());

  if (keepThirdPerson) {
    isThirdPerson = true;
    isThirdPersonView.value = true;
    playerAvatar?.setMode('third');
  } else {
    exitThirdPerson();
  }

  velocityY = 0;
  isGrounded = true;
  loadingProgress.value = 100;

  if (useFade) {
    await wait(120);
    if (mySeq !== roomLoadSeq) return;

    if (roomTransitionAd.value?.id === mySeq) {
      roomTransitionAd.value.ready = true;
      return;
    }

    isTransitioning.value = false;
  }

  playRoomWelcome();
};

const resumeWalk = () => {
  if (rouletteView && camera) {
    if (rouletteView.roomId === 'slot-room') currentRoomRuntime?.leaveSlot?.();
    camera.position.copy(rouletteView.position);
    camera.quaternion.copy(rouletteView.rotation);
    playerEyePos.copy(rouletteView.position);
    seatedZone.value = rouletteView.previousSeat;
    if (seatedZone.value) seatTargetPos.copy(rouletteView.position);
    rouletteView = null;
    rouletteHead.reset();
    slotHead.reset();
  }
  isGameModalOpen.value = false;
  resetMoveState();
  refreshHud();
  try {
    controls?.lock();
  } catch {}
};

const pauseWalk = () => {
  isFreeLookActive.value = false;
  exitThirdPerson();
  isGameModalOpen.value = true;
  resetMoveState();
  controls?.unlock();
};

const goToRoom = (roomId) =>
  loadRoom(roomId, { fromRoomId: currentRoom?.id || null, useFade: true });

const onSwitchRoomEvent = (e) => {
  const targetRoomId = e?.detail?.roomId;
  if (targetRoomId) {
    goToRoom(targetRoomId);
  }
};

function captureView() {
  return currentRoom && camera
    ? {
        roomId: currentRoom.id,
        position: camera.position.toArray(),
        quaternion: camera.quaternion.toArray(),
        seatId: seatedZone.value?.id,
      }
    : null;
}

function prepareForGameExit() {
  clearCacheOnExit = true;
  pauseWalk();
}

async function prepareTableRoom(roomId) {
  if (currentRoom?.id !== roomId) await goToRoom(roomId);
  if (currentRoom?.id !== roomId || !camera) return false;
  if (isTransitioning.value) {
    await new Promise((resolve) => {
      const stop = watch(isTransitioning, (active) => {
        if (!active) { stop(); resolve(); }
      });
    });
  }
  return !sceneDisposed && currentRoom?.id === roomId;
}

function seatTableView(position, lookAt) {
  pauseWalk();
  rouletteView = {
    position: camera.position.clone(),
    rotation: camera.quaternion.clone(),
    previousSeat: seatedZone.value,
    roomId: currentRoom.id,
    yaw: 0,
    pitch: 0,
    base: new THREE.Quaternion(),
    drag: null,
  };
  seatedZone.value = null;
  camera.position.fromArray(position);
  camera.lookAt(...lookAt);
  playerEyePos.copy(camera.position);
  rouletteView.base.copy(camera.quaternion);
  (currentRoom.id === 'slot-room' ? slotHead : rouletteHead).reset();
  return true;
}

async function seatRoulette() {
  if (!await prepareTableRoom('roulette-room')) return false;
  return seatTableView([0.45, 1.63, 1.38], [0.66, 1.24, -1.10]);
}

async function seatSlot(id, pos) {
  if (!await prepareTableRoom('slot-room')) return false;
  const station = currentRoomRuntime?.seatSlot?.(id, pos);
  return station ? seatTableView(station.position, station.lookAt) : false;
}

function slotLeverScreen() {
  return currentRoomRuntime?.leverScreen?.(renderer?.domElement.getBoundingClientRect());
}

function slotRound(action, ...args) {
  if (currentRoom?.id !== 'slot-room') return;
  return currentRoomRuntime?.[action]?.(...args);
}

function trackRouletteLook(sample) {
  if (!rouletteView) return;
  const head = rouletteView.roomId === 'slot-room' ? slotHead : rouletteHead;
  if (!sample) head.reset();
  else head.frame(sample.face, performance.now(), sample.headPose);
}

function rouletteRound(action, ...args) {
  if (currentRoom?.id !== 'roulette-room') return;
  return currentRoomRuntime?.[action]?.(...args);
}

function adjustRouletteLook(dx, dy) {
  if (!rouletteView) return;
  rouletteView.yaw = THREE.MathUtils.clamp(rouletteView.yaw + dx, -Math.PI * 0.92, Math.PI * 0.92);
  rouletteView.pitch = THREE.MathUtils.clamp(rouletteView.pitch + dy, -0.48, 0.48);
}

defineExpose({
  tabletCollection: { skins: skinShop, keys: secretInventory },
  resumeWalk,
  pauseWalk,
  refreshHud,
  goToRoom,
  captureView,
  prepareForGameExit,
  seatRoulette,
  trackRouletteLook,
  rouletteRound,
  seatSlot,
  slotRound,
  slotLeverScreen,
});

const SEAT_THIRD_PERSON_DIST = 4.2;
const seatYaw = ref(0);

const sitOnSeat = (zone) => {
  if (!zone || !camera) return;
  savedStandPos.copy(camera.position);
  seatTargetPos.set(...zone.sitPos);
  seatedZone.value = zone;

  if (Array.isArray(zone.lookAt)) {
    const dx = zone.lookAt[0] - zone.sitPos[0];
    const dz = zone.lookAt[2] - zone.sitPos[2];
    if (Math.hypot(dx, dz) > 0.001) {
      seatYaw.value = Math.atan2(-dx, -dz);
    } else {
      seatYaw.value = getCameraYaw();
    }
  }

  resetMoveState();
  velocityY = 0;
  playerEyePos.copy(seatTargetPos);
  if (!isThirdPerson) {
    camera.position.copy(seatTargetPos);
    camera.lookAt(...zone.lookAt);
  }
  try {
    controls?.lock();
  } catch {}
};

const standUpFromSeat = () => {
  if (!seatedZone.value || !camera) return;
  playerEyePos.copy(savedStandPos);
  velocityY = 0;
  isGrounded = true;
  seatedZone.value = null;
  if (!isThirdPerson) {
    camera.position.copy(savedStandPos);
  }
};

const triggerOpenGame = (zone) => {
  if (!zone) return;
  isFreeLookActive.value = false;
  exitThirdPerson();
  isGameModalOpen.value = true;
  resetMoveState();
  controls?.unlock();
  emit('open-game', zone.id, zone.pos);
};

const buyVendingDrink = createVendingPurchase({
  duckMusic,
  onPurchase(balance) {
    onExternalHudSync({ detail: { chipBalance: balance } });
    showHudNotice('음료가 나왔습니다 · −1 CHIP');
  },
  onError: showHudNotice,
});

const handleInteract = (zone) => {
  if (!zone || isTransitioning.value) return;
  if (zone.type === 'lobby-game-guide') {
    if (currentRoom?.id === 'lobby-room') openLobbyGameGuide(zone.roomId);
    return;
  }
  if (zone.type === 'secret-skin') {
    const room = currentRoom;
    const active = currentRoomRuntime?.resolveSecretInteraction?.();
    if (!room?.secretKey || active?.skinCode !== zone.skinCode || active.status !== 'available' || skinShop.busy.value) return;
    void skinShop.claimSecret(zone.skinCode).then(ok => {
      if (currentRoom !== room) return;
      showHudNotice(ok ? zone.name + ' 완료 · 옷장에서 장착할 수 있습니다.' : skinShop.error.value);
    });
    return;
  }
  if (zone.type === 'wardrobe') { openSkinWardrobe(); return; }
  if (zone.type === 'room-guide' && zone.guide === 'poker') {
    showPokerGuide.value = true;
    resetMoveState();
    controls?.unlock();
    return;
  }
  const roomNotice = currentRoomRuntime?.interact?.(zone);
  if (roomNotice) {
    showHudNotice(roomNotice);
    return;
  }
  if (zone.type === 'seat') {
    sitOnSeat(zone);
  } else if (zone.type === 'portal') {
    loadRoom(zone.id, { fromRoomId: currentRoom?.id || null, useFade: true });
  } else if (zone.type === 'product-sale') {
    resetMoveState();
    controls?.unlock();
    const url = new URL(import.meta.env.BASE_URL + 'salepage/index.html', window.location.origin);
    url.searchParams.set('product', zone.productId);
    window.open(url.href, '_blank', 'noopener,noreferrer');
  } else if (zone.type === 'vending' && zone.id !== 'pool-jacuzzi') {
    void buyVendingDrink();
  } else if (zone.type === 'vending') {
    const drinks = [
      '아이스 아메리카노 ☕',
      'VIP 샴페인 🥂',
      '에너지 드링크 ⚡',
      '스파클링 워터 🫧',
    ];
    showHudNotice(`자판기에서 ${drinks[Math.floor(Math.random() * drinks.length)]}를 뽑았습니다!`);
  } else if (zone.type === 'billiards') {
    const shots = ['나이스 브레이크 샷! 🎱', '3쿠션 성공! 🎱', '깔끔한 포켓 인! 🎱'];
    showHudNotice(shots[Math.floor(Math.random() * shots.length)]);
  } else if (zone.type === 'bartender') {
    const cocktails = [
      '돔 페리뇽 빈티지 샴페인 🥂',
      '아우레움 골드 마티니 🍸',
      '맥캘란 30년산 싱글몰트 🥃',
      '시그니처 로즈 칵테일 🍷',
    ];
    showHudNotice(
      `VIP 바텐더가 ${cocktails[Math.floor(Math.random() * cocktails.length)]}을(를) 서빙했습니다!`,
    );
  } else if (zone.type === 'photo-zone') {
    showHudNotice('📸 CASH-NO VIP 스카이 야경 포토존에서 기념 촬영을 완료했습니다!');
  } else if (zone.type === 'doorman') {
    const line = '캐시노에 오신 것을 환영합니다. 1층 메인 홀과 2층 VIP 라운지를 즐겨보세요.';
    showHudNotice('🎩 도어맨: ' + line);
    playNpcVoice('entrance-room');
  } else if (zone.type === 'reception') {
    showHudNotice(
      '🛎️ 컨시어지: "오늘의 VIP 랭킹과 잭팟 현황은 2층 라운지 보드에서 실시간 확인 가능합니다."',
    );
  } else if (zone.type === 'elevator-exit') {
    if (elevatorPromptOpen.value || elevatorDeparting.value) return;
    controls?.unlock();
    resetMoveState();
    elevatorPromptOpen.value = true;
    elevatorConfirm.value?.showModal();
  } else if (zone.type === 'test-drive') {
    if (!showTestDrive.value) {
      pauseWalk();
      showTestDrive.value = true;
    }
  } else if (zone.type === 'display-car') {
    const specs = [
      'CASH-NO EDITION HYPERCAR — V12 6.5L 자연흡기 / 780마력 🏎️',
      'VIP 시즌 랭킹 1위 특별 전시 차량 (로즈 골드 메탈릭 한정판) ✨',
      '제로백 2.8초 · 최고 속도 355km/h 하이퍼카 🏁',
    ];
    showHudNotice(specs[Math.floor(Math.random() * specs.length)]);
  } else if (zone.type === 'seotda' || zone.id === 'seotda-zone') {
  triggerOpenGame({ ...zone, id: 'seotda' });
  } else {
    triggerOpenGame(zone);
  }
};

function prepareCombatAudio(){
  if(!camera||!scene||combatAudio)return;
  try{combatAudio=new CombatAudio(camera);void combatAudio.preload();}catch{}
}
function playCombatSound(name,position){
  prepareCombatAudio();
  combatAudio?.play(name,position,scene);
}
function shakeCombatCamera(duration){
  if(!renderer?.domElement||isGameModalOpen.value)return;
  combatShake?.cancel();
  combatShake=renderer.domElement.animate([{transform:'translate(0,0)'},{transform:'translate(-6px,3px)'},{transform:'translate(5px,-4px)'},{transform:'translate(-3px,2px)'},{transform:'translate(1px,-1px)'},{transform:'translate(0,0)'}],{duration:duration*1000,easing:'ease-out'});
}
function combatContext(){
  return {room:currentRoom,colliders:roomColliders,players:Array.from(remotePlayers?.players.values()||[]),listenerPosition:playerEyePos,sound:playCombatSound,shake:shakeCombatCamera};
}
const triggerLocalAction = (action, timeScale = 1.0) => {
  const special=playerAvatar?.specialAction(action);
  if(action==='ultimate'&&!special)return;
  if (special || (action === 'punch' && playerAvatar?.isSkinActive())) enterThirdPerson();
  const accepted=playerAvatar?.triggerAction(action,timeScale,special?combatContext():undefined);
  if(special&&!accepted)return;
  if(special&&isUltimate(special))resetMoveState();
  if(!special&&playerAvatar?.isUltimateActive)return;
  if (lobbySocket?.connected) {
    lobbySocket.emit('lobby:action', {roomId:currentRoom?.id||DEFAULT_ROOM_ID,action:special||action,timeScale:special?1:timeScale,avatarState:createAvatarSnapshot(playerAvatar,avatarMotion)});
  }
};

const isTypingInInput = () => {
  const tag = document.activeElement?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA';
};

const onFreeLookMouseMove = (e) => {
  if (!isFreeLookActive.value) return;
  freeLookYaw -= e.movementX * 0.005;
  freeLookPitch = THREE.MathUtils.clamp(freeLookPitch + e.movementY * 0.004, -0.35, 0.75);
};

const onKeyDown = (e) => {
  if (isTypingInInput()) return;
  if (showSecretInventory.value && (e.code === 'Escape' || e.code === 'KeyI')) {
    e.preventDefault();
    if (!e.repeat) closeSecretInventory();
    return;
  }
  if (isOverlayOpen.value) return;
  if ((e.code === 'KeyI' || e.key?.toLowerCase() === 'i') && !e.repeat) {
    e.preventDefault();
    openSecretInventory();
    return;
  }
  if (currentRoomRuntime?.inputBlocked) return;

  if ((e.code === 'AltLeft' || e.code === 'AltRight') && !e.repeat) {
    e.preventDefault();
    lockedAvatarYaw = playerAvatar?.group?.rotation.y ?? getCameraYaw();
    freeLookYaw = lockedAvatarYaw + Math.PI;
    freeLookPitch = 0.12;
    isFreeLookActive.value = true;
    if (!isThirdPerson) {
      isThirdPerson = true;
      isThirdPersonView.value = true;
      playerAvatar?.setMode('third');
    }
    return;
  }

  if (e.code === 'KeyV' && !e.repeat) {
    if (isThirdPerson) {
      exitThirdPerson();
      showHudNotice('🎥 1인칭 시점으로 전환했습니다.');
    } else {
      enterThirdPerson();
      showHudNotice('🧍 3인칭 시점으로 전환했습니다.');
    }
    return;
  }

  if (seatedZone.value) {
    if ((e.code === 'KeyE' || e.code === 'Space') && !e.repeat) {
      e.preventDefault();
      standUpFromSeat();
    }
    return;
  }
  if(e.code==='KeyT'&&!e.repeat&&controls?.isLocked&&playerAvatar?.toggleIronMan(combatContext())){
    enterThirdPerson();resetMoveState();e.preventDefault();
    lobbySocket?.emit('lobby:action',{roomId:currentRoom?.id,action:playerAvatar.skin.armored?'ironman-transform-on':'ironman-transform-off',timeScale:1,avatarState:createAvatarSnapshot(playerAvatar,avatarMotion)});return;
  }
  if (e.code === 'KeyT' && !e.repeat && controls?.isLocked && playerAvatar?.toggleHulk(() => lobbySocket?.emit('lobby:action', {roomId: currentRoom?.id, action:'hulk-scream', timeScale:1}))) {
    enterThirdPerson();
    e.preventDefault();
    return;
  }
  if (e.code === 'KeyR' && !e.repeat && controls?.isLocked && isGrounded) {
    e.preventDefault();triggerLocalAction('ultimate',1);return;
  }
  if((playerAvatar?.isUltimateActive||playerAvatar?.isTransforming) && ['Space','KeyF','KeyG','KeyT','Digit1','Digit2','Digit3','KeyE'].includes(e.code))return;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') moveState.sprint = true;
  if (e.code === 'KeyW') moveState.forward = true;
  if (e.code === 'KeyS') moveState.backward = true;
  if (e.code === 'KeyA') moveState.left = true;
  if (e.code === 'KeyD') moveState.right = true;
  if (e.code === 'KeyC' && controls?.isLocked && playerAvatar?.handleDescend()) return;
  if (e.code === 'Space' && !e.repeat && controls?.isLocked && playerAvatar?.handleSpace(performance.now())) {
    e.preventDefault();
    if (playerAvatar.isFlying()) enterThirdPerson();
    return;
  }
  if (e.code === 'Space' && !e.repeat && controls?.isLocked) {
    if (isGrounded) {
      velocityY = JUMP_FORCE * (playerAvatar?.jumpMultiplier ?? 1);
      isGrounded = false;
      playerAvatar?.beginJump();
    } else {
      const ceilingClearance = (currentRoom?.size?.height ?? Infinity) - playerEyePos.y - 0.35;
      const impulse = playerAvatar?.tryDoubleJump(JUMP_FORCE, GRAVITY, ceilingClearance) ?? 0;
      if (impulse > 0) {
        e.preventDefault();
        velocityY = impulse;
      }
    }
  }

  if (e.code === 'KeyF' && !e.repeat && controls?.isLocked) {
    triggerLocalAction('punch', 1.15);
  }
  if (e.code === 'KeyG' && !e.repeat && controls?.isLocked) {
    triggerLocalAction('kick', 1.1);
  }
  if (e.code === 'KeyE' && !e.repeat && nearbyZone.value) {
    handleInteract(nearbyZone.value);
  }
  if (e.code === 'Digit1' && !e.repeat && controls?.isLocked) triggerLocalAction('dance', 1.0);
  if (e.code === 'Digit2' && !e.repeat && controls?.isLocked) triggerLocalAction('hiphop', 1.0);
  if (e.code === 'Digit3' && !e.repeat && controls?.isLocked) triggerLocalAction('talk', 1.0);
};

const handleTypingChange = (typing) => {
  if (typing) {
    resetMoveState();
    controls?.unlock();
  }
};

const onKeyUp = (e) => {
  playerAvatar?.handleKeyUp(e.code);
  if (e.code === 'AltLeft' || e.code === 'AltRight') {
    isFreeLookActive.value = false;
  }
  if (e.code === 'KeyW') moveState.forward = false;
  if (e.code === 'KeyS') moveState.backward = false;
  if (e.code === 'KeyA') moveState.left = false;
  if (e.code === 'KeyD') moveState.right = false;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') moveState.sprint = false;
};

const handleResize = () => {
  if (!containerRef.value || !camera || !renderer) return;
  const width = containerRef.value.clientWidth;
  const height = containerRef.value.clientHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  postFx?.resize(width, height);
};

const emitLobbyJoin = () => {
  if (!lobbySocket?.connected) return;
  lobbySocket.emit('lobby:join', {
    userId: hudProfile.value?.userId ?? hudProfile.value?.id ?? null,
    nickname: hudProfile.value?.nickname || 'Guest',
    roomId: currentRoom?.id || DEFAULT_ROOM_ID,
    position: { x: feetPosVec.x, y: feetPosVec.y, z: feetPosVec.z },
    rotationY: getCameraYaw(),
    avatarState: createAvatarSnapshot(playerAvatar, avatarMotion),
  });
};

watch(
  () => [hudProfile.value?.userId ?? hudProfile.value?.id, hudProfile.value?.nickname],
  ([, nickname]) => {
    if (nickname) emitLobbyJoin();
  },
);

onMounted(() => {
  refreshHud();
  window.addEventListener('casino:hud-sync', onExternalHudSync);
  window.addEventListener('casino:switch-room', onSwitchRoomEvent);

  const width = containerRef.value.clientWidth;
  const height = containerRef.value.clientHeight;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0b10);
  scene.fog = new THREE.FogExp2(0x0b0b10, 0.011);

  camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 120);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.72;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.14;
  pmremGenerator.dispose();

  postFx = createPostProcessing(renderer, scene, camera, width, height);
  stopGraphics = bindRendererSettings(renderer, Math.min(window.devicePixelRatio || 1, 1.5),
    handleResize, postFx.composer);
  containerRef.value.appendChild(renderer.domElement);

  controls = new PointerLockControls(camera, renderer.domElement);
  playerAvatar = new SkinAvatarController({ scene });
  watch(() => skinShop.equippedCode.value, code => {
    emit('skin-changed', code);
    if(code==='HULK'||code==='SASUKE'||code==='IRONMAN')prepareCombatAudio();
    playerAvatar?.setSkin(code).catch(() => showHudNotice('스킨 모델을 불러오지 못했습니다.'));
  });
  watch(() => isLoggedIn.value ? hudProfile.value?.userId : null, userId => {
    skinShop.reset();
    void playerAvatar?.setSkin(null);
    if (userId) {
      void skinShop.refresh();
      secretInventory.start();
    } else {
      secretInventory.reset();
      showSecretInventory.value = false;
    }
  }, { immediate: true });


  remotePlayers = createRemotePlayersManager(scene);
  remoteSkillEffects=new RemoteSkillEffects(scene,id=>remotePlayers?.players.get(id),combatContext);
  const realtimeUrl = `http://${window.location.hostname}:3001`;
  lobbySocket = io(realtimeUrl, { transports: ['websocket', 'polling'] });
  chatSocket.value = lobbySocket;

  lobbySocket.on('connect', () => {
    emitLobbyJoin();
  });

  lobbySocket.on('lobby:players', (list) => {
    if (!Array.isArray(list)) return;
    list.forEach((p) => {
      if (p?.socketId && p.socketId !== lobbySocket?.id) {
        remotePlayers?.upsertPlayer(p);
      }
    });
  });
  lobbySocket.on('lobby:playerJoined', (p) => {
    if (p?.socketId && p.socketId !== lobbySocket?.id) remotePlayers?.upsertPlayer(p);
  });
  lobbySocket.on('lobby:playerMoved', (p) => {
    if (p?.socketId && p.socketId !== lobbySocket?.id) remotePlayers?.upsertPlayer(p);
  });
  lobbySocket.on('lobby:playerAction', ({ socketId, action, timeScale, roomId, avatarState }) => {
    if (!socketId || socketId === lobbySocket?.id || roomId !== currentRoom?.id) return;
    const remote = remotePlayers?.players.get(socketId);
    if (!remote || remote.roomId !== roomId) return;
    if (avatarState !== undefined) remotePlayers.upsertPlayer({ socketId, roomId, avatarState });
    if (remote.avatarState !== undefined && action !== 'hulk-scream') {
      const context = combatContext();
      context.players = context.players.filter(player => player !== remote);
      context.players.push({ currentPos: playerEyePos.clone().add(new THREE.Vector3(0, -EYE_HEIGHT, 0)) });
      context.shake = duration => { if (playerEyePos.distanceTo(remote.currentPos) < 8) shakeCombatCamera(duration); };
      remotePlayers.triggerPlayerAction(socketId, action, timeScale, context);
      return;
    }
    if(SPECIAL_ACTIONS.has(action)||IRONMAN_TRANSFORM_ACTIONS.has(action)){void remoteSkillEffects?.trigger(socketId,action,roomId);return;}
    if (action === 'hulk-scream') {
      if (socketId === lobbySocket?.id || roomId !== currentRoom?.id || seatedZone.value) return;
      const source = remotePlayers?.players.get(socketId);
      if (!source) return;
      if (source.roomId === currentRoom?.id) receiveHulkScream(hulkKnockback, playerEyePos, source);
      return;
    }
    if (socketId && socketId !== lobbySocket?.id) {
      if(action==='punch'&&remoteSkillEffects?.triggerIronManPunch(socketId))return;
      remotePlayers?.triggerPlayerAction(socketId, action, timeScale);
    }
  });
  lobbySocket.on('lobby:playerLeft', ({ socketId }) => {remoteSkillEffects?.remove(socketId);remotePlayers?.removePlayer(socketId);});
  lobbySocket.on('chat:message', (data) => {
    if (!data?.message) return;
    if (data.scope === 'room' && data.roomId !== currentRoom?.id) return;

    if (data.socketId === lobbySocket?.id) {
      showLocalChatBubble(data.message);
    } else if (data.socketId) {
      remotePlayers?.showChatBubble?.(data.socketId, data.message);
    }
  });

  renderer.domElement.addEventListener('click', () => {
    if (!isOverlayOpen.value) controls.lock();
  });

  scene.add(new THREE.HemisphereLight(0xffd79a, 0x0c090a, 0.22));

  const params = new URLSearchParams(window.location.search);
  const startRoomId = ROOMS[props.restoreView?.roomId]
    ? props.restoreView.roomId
    : ROOMS[params.get('room')]
      ? params.get('room')
      : DEFAULT_ROOM_ID;

  const navigation = performance.getEntriesByType('navigation')[0];
  const reloadArrival =
    navigation?.type === 'reload' &&
    !props.restoreView &&
    startRoomId === 'entrance-room' &&
    !window.__cashNoInitialSceneLoaded;

  window.__cashNoInitialSceneLoaded = true;

  loadRoom(startRoomId, {
    useFade: false,
    introArrival: !props.restoreView && !reloadArrival,
    openOnArrival: reloadArrival,
  }).then(() => {
    if (sceneDisposed || !props.restoreView || currentRoom?.id !== props.restoreView.roomId) return;
    camera.position.fromArray(props.restoreView.position);
    camera.quaternion.fromArray(props.restoreView.quaternion);
    if (props.restoreView.seatId) {
      seatedZone.value = currentRoom.seats?.find((s) => s.id === props.restoreView.seatId) || null;
      seatTargetPos.copy(camera.position);
    }
    playerEyePos.copy(camera.position);
    feetPosVec.set(playerEyePos.x, Math.max(0, playerEyePos.y - EYE_HEIGHT), playerEyePos.z);
    playerAvatar?.syncTransform(feetPosVec, getCameraYaw());
  });

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onFreeLookMouseMove);
  window.addEventListener('blur', () => {
  playerAvatar?.stopFlight();
  isFreeLookActive.value = false;
  exitThirdPerson();
  });
  window.addEventListener('resize', handleResize);

  const animate = () => {
    animationId = requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);
    updateElevatorExit(delta);
    let isMoving = elevatorDeparting.value && elevatorDepartureTime > .6 && elevatorDepartureTime < 3.15;
    let isRunning = false;
    let isClimbingStairs = false;
    const isSeatedNow = Boolean(seatedZone.value);
    const wz = currentRoom?.waterZone;
    const isSwimming = Boolean(
      wz &&
        !isSeatedNow &&
        playerEyePos.x >= wz.minX &&
        playerEyePos.x <= wz.maxX &&
        playerEyePos.z >= wz.minZ &&
        playerEyePos.z <= wz.maxZ,
    );

    if (isSeatedNow || isSwimming || isOverlayOpen.value || !controls.isLocked) {
      if (playerAvatar?.isFlying()) playerAvatar.stopFlight();
    }
    if (isSeatedNow) {
      playerEyePos.lerp(seatTargetPos, Math.min(1, delta * 12));
      if (!isThirdPerson) {
        camera.position.copy(playerEyePos);
      }
    } else if (!isOverlayOpen.value && currentRoom && !currentRoomRuntime?.inputBlocked) {
      const previousWalkZ = playerEyePos.z;
      if (controls.isLocked && !playerAvatar?.isUltimateActive && !playerAvatar?.isTransforming) {
      const moveZ = Number(moveState.forward) - Number(moveState.backward);
      const moveX = Number(moveState.right) - Number(moveState.left);
      isMoving = moveZ !== 0 || moveX !== 0;
      isRunning = isMoving && moveState.sprint && isGrounded;
      const isOnClimbNow = climbHoldTimer > 0 && isMoving;
      const moveSpeed = playerAvatar?.speed ?? (isSwimming
        ? isRunning
          ? SWIM_SPEED * 1.35
          : SWIM_SPEED
        : isOnClimbNow
          ? isRunning
            ? STAIR_SPEED * 1.35
            : STAIR_SPEED
          : isRunning
            ? RUN_SPEED
            : WALK_SPEED);

      if (!isThirdPerson && !isFreeLookActive.value) {
        controls.moveForward(moveZ * moveSpeed * delta);
        controls.moveRight(moveX * moveSpeed * delta);
        playerEyePos.x = camera.position.x;
        playerEyePos.z = camera.position.z;
      } else if (isMoving) {
        const basisYaw = isFreeLookActive.value ? lockedAvatarYaw : getCameraYaw();
        const fwdX = -Math.sin(basisYaw);
        const fwdZ = -Math.cos(basisYaw);
        const rightX = Math.cos(basisYaw);
        const rightZ = -Math.sin(basisYaw);
        playerEyePos.x += (fwdX * moveZ + rightX * moveX) * moveSpeed * delta;
        playerEyePos.z += (fwdZ * moveZ + rightZ * moveX) * moveSpeed * delta;
      }
    }

      if (hulkKnockback.lengthSq()>.01) { playerEyePos.addScaledVector(hulkKnockback,delta); hulkKnockback.multiplyScalar(Math.exp(-5*delta)); }
      resolvePlayerCollision(playerEyePos, roomColliders);
      constrainHulkBody(playerEyePos, roomColliders, playerAvatar?.hulkGrowth ?? 0);

      const wallMargin = 0.6 + (playerAvatar?.hulkGrowth ?? 0)*0.2;
      const halfW = currentRoom.size.width / 2 - wallMargin;
      const halfD = currentRoom.size.depth / 2 - wallMargin;
      playerEyePos.x = THREE.MathUtils.clamp(playerEyePos.x, -halfW, halfW);
      const rearExtension = currentRoom.rearWalkExtension;
      const maxWalkZ = rearExtension && Math.abs(playerEyePos.x) < rearExtension.halfWidth
        ? rearExtension.maxZ : halfD;
      playerEyePos.z = THREE.MathUtils.clamp(playerEyePos.z, -halfD, maxWalkZ);
      currentRoomRuntime?.constrainWalk?.(playerEyePos, previousWalkZ);

      const prevFeetY = playerEyePos.y - EYE_HEIGHT;
      const flying = playerAvatar?.isFlying();
      if (!flying) {
        velocityY -= GRAVITY * delta;
        playerEyePos.y += velocityY * delta;
      }

      let groundY = 0;
      if (walkableMeshes.length > 0) {
        raycaster.set(playerEyePos, downDir);
        const hits = raycaster.intersectObjects(walkableMeshes, true);
        const maxStepUp = 0.65;
        const validHit = hits.find((h) => h.point.y <= prevFeetY + maxStepUp);
        if (validHit) {
          groundY = validHit.point.y;
        }
      }

      const targetEyeY = groundY + EYE_HEIGHT;

      if (flying) {
        velocityY = 0;
        isGrounded = false;
        playerAvatar.stepFlight(playerEyePos, targetEyeY, currentRoom.size.height, delta, controls.isLocked);
      } else if (playerEyePos.y <= targetEyeY && velocityY <= 0) {
        playerEyePos.y = targetEyeY;
        velocityY = 0;
        isGrounded = true;
      } else if (isGrounded && velocityY <= 0 && playerEyePos.y - targetEyeY <= 0.45) {
        playerEyePos.y = targetEyeY;
        velocityY = 0;
        isGrounded = true;
      } else {
        isGrounded = false;
      }
      const groundDiff = groundY - lastGroundY;
      if (isMoving && isGrounded && groundDiff > 0.015) {
        climbHoldTimer = 0.32;
      } else if (isMoving && isGrounded && groundY > 0.15 && groundDiff >= -0.005) {
        climbHoldTimer = Math.max(0, climbHoldTimer - delta);
      } else {
        climbHoldTimer = 0;
      }
      lastGroundY = groundY;
      isClimbingStairs = isMoving && isGrounded && climbHoldTimer > 0;

      if (!isThirdPerson && !isFreeLookActive.value) {
        camera.position.copy(playerEyePos);
      }
    }

    const yaw = elevatorDeparting.value ? Math.PI : isSeatedNow
      ? seatYaw.value
      : isFreeLookActive.value
        ? lockedAvatarYaw
        : getCameraYaw();
    const sitEyeY = seatedZone.value?.sitPos?.[1] ?? 1.15;
    const feetYPos = isSeatedNow
      ? sitEyeY - SEAT_AVATAR_EYE_OFFSET
      : isSwimming
        ? wz.waterY - 1.15
        : Math.max(0, playerEyePos.y - EYE_HEIGHT);

    feetPosVec.set(playerEyePos.x, feetYPos, playerEyePos.z);
    playerAvatar?.syncTransform(feetPosVec, yaw);
    avatarMotion = {
      isMoving,
      isRunning,
      isSeated: isSeatedNow,
      seatPose: seatedZone.value?.pose || 'sit',
      isSwimming,
      isJumping: !isGrounded && !isSwimming,
      isClimbingStairs,
      climbTimeScale: isRunning ? 1.35 : 1.0,
    };
    playerAvatar?.update(delta, avatarMotion);

    if (isFreeLookActive.value && currentRoom) {
      const clampHalfW = currentRoom.size.width / 2 - 0.5;
      const clampHalfD = currentRoom.size.depth / 2 - 0.5;
      freeLookTarget.set(feetPosVec.x, feetPosVec.y + 1.55, feetPosVec.z);

      const radius = 1.85;
      const horizDist = Math.cos(freeLookPitch) * radius;
      const targetX = THREE.MathUtils.clamp(
        feetPosVec.x + Math.sin(freeLookYaw) * horizDist,
        -clampHalfW,
        clampHalfW,
      );
      const targetY = Math.max(0.5, freeLookTarget.y + Math.sin(freeLookPitch) * radius);
      const targetZ = THREE.MathUtils.clamp(
        feetPosVec.z + Math.cos(freeLookYaw) * horizDist,
        -clampHalfD,
        clampHalfD,
      );

      camera.position.set(targetX, targetY, targetZ);
      camera.lookAt(freeLookTarget);
    } else if (isThirdPerson && currentRoom) {
      camera.getWorldDirection(camDir);
      const hulkGrowth=playerAvatar?.hulkGrowth ?? 0;
      const dist = isSeatedNow ? SEAT_THIRD_PERSON_DIST : THIRD_PERSON_DIST*(1+hulkGrowth*.55);
      const heightOff = isSeatedNow
        ? THIRD_PERSON_HEIGHT_OFFSET + 0.35
        : THIRD_PERSON_HEIGHT_OFFSET+hulkGrowth*.75;
      const clampHalfW = currentRoom.size.width / 2 - 0.5;
      const clampHalfD = currentRoom.size.depth / 2 - 0.5;

      const targetX = THREE.MathUtils.clamp(
        playerEyePos.x - camDir.x * dist,
        -clampHalfW,
        clampHalfW,
      );
      const targetY = Math.max(0.5, playerEyePos.y + heightOff - camDir.y * dist);
      const targetZ = THREE.MathUtils.clamp(
        playerEyePos.z - camDir.z * dist,
        -clampHalfD,
        clampHalfD,
      );

      desiredCamPos.set(targetX, targetY, targetZ);
      camera.position.lerp(desiredCamPos, Math.min(1, delta * 18));
    }

    if (rouletteView) {
      const head = (rouletteView.roomId === 'slot-room' ? slotHead : rouletteHead).update(delta);
      rouletteRotation.set(
        rouletteView.pitch + THREE.MathUtils.clamp(head.pitch, -0.22, 0.22),
        rouletteView.yaw + THREE.MathUtils.clamp(head.yaw, -0.75, 0.75),
        0,
      );
      camera.quaternion.copy(rouletteView.base).multiply(rouletteOffset.setFromEuler(rouletteRotation));
    }

    updateRoomNpcs(roomNpcs, camera, delta, clock.elapsedTime);

    remotePlayers?.update(delta);
    remoteSkillEffects?.update(delta);

    if (localChatBubble) {
      localChatBubble.sprite.visible = isThirdPerson;
      localChatBubble.sprite.position.set(feetPosVec.x, feetPosVec.y + 2.35, feetPosVec.z);
      if (!localChatBubble.update(delta)) {
        localChatBubble.dispose();
        localChatBubble = null;
      }
    }

    const now = performance.now();
    if (lobbySocket?.connected && currentRoom) {
      const nickname = hudProfile.value?.nickname || 'Guest';
      const roomChanged = currentRoom.id !== lastSentSocketState.roomId;
      const avatarState = createAvatarSnapshot(playerAvatar, avatarMotion);
      const avatarKey = JSON.stringify(avatarState);
      const changed =
        roomChanged ||
        avatarKey !== lastSentSocketState.avatarKey ||
        nickname !== lastSentSocketState.nickname ||
        Math.abs(feetPosVec.x - lastSentSocketState.x) > 0.01 ||
        Math.abs(feetPosVec.y - lastSentSocketState.y) > 0.01 ||
        Math.abs(feetPosVec.z - lastSentSocketState.z) > 0.01 ||
        Math.abs(yaw - lastSentSocketState.rotY) > 0.02;

      if (changed && (roomChanged || now - lastSocketSyncTime >= 60)) {
        lastSocketSyncTime = now;
        lastSentSocketState.roomId = currentRoom.id;
        lastSentSocketState.nickname = nickname;
        lastSentSocketState.x = feetPosVec.x;
        lastSentSocketState.y = feetPosVec.y;
        lastSentSocketState.z = feetPosVec.z;
        lastSentSocketState.rotY = yaw;
        lastSentSocketState.avatarKey = avatarKey;

        lobbySocket.emit('lobby:move', {
          userId: hudProfile.value?.userId ?? hudProfile.value?.id ?? null,
          nickname,
          roomId: currentRoom.id,
          position: { x: feetPosVec.x, y: feetPosVec.y, z: feetPosVec.z },
          rotationY: yaw,
          avatarState,
        });
      }
    }
    updateListenerPosition(playerEyePos, delta);
    currentRoomRuntime?.update(delta, {
      playerPosition: playerEyePos,
      seatedZone: seatedZone.value,
    });
    if (rouletteView) currentRoomRuntime?.applyCamera?.(camera, playerEyePos);

    let closest = null;
    let minDist = Infinity;
    let aimedZone = null;
    let minAimDistance = Infinity;
    let assistedZone = null;
    let minAssistDistance = Infinity;
    if (!seatedZone.value && currentRoom && !isTransitioning.value && !currentRoomRuntime?.inputBlocked) {
      const refX = isThirdPerson ? playerEyePos.x : camera.position.x;
      const refY = isThirdPerson ? playerEyePos.y : camera.position.y;
      const refZ = isThirdPerson ? playerEyePos.z : camera.position.z;

      const allZones = [...(currentRoom.interactables || []), ...(currentRoom.seats || []), ...(currentRoom.id === 'lobby-room' ? [wardrobeZone] : [])];
      camera.getWorldDirection(camDir);
      for (const zone of allZones) {
        const dx = refX - zone.pos[0];
        const dy = refY - EYE_HEIGHT - (zone.pos[1] || 0);
        const dz = refZ - zone.pos[2];
        if (Math.abs(dy) > 1.8) continue;
        const dist = Math.hypot(dx, dy, dz);
        if (dist > zone.radius) continue;
        if (zone.aim) {
          const aimDistance = interactionAimDistance(camera.position, camDir, zone.aim);
          if (aimDistance < minAimDistance) {
            minAimDistance = aimDistance;
            aimedZone = zone;
          }
          if (zone.assistAim) {
            const assistDistance = interactionAimDistance(camera.position, camDir, zone.assistAim);
            if (assistDistance < minAssistDistance) {
              minAssistDistance = assistDistance;
              assistedZone = zone;
            }
          }
        } else if (dist < minDist) {
          minDist = dist;
          closest = zone;
        }
      }
      closest = aimedZone || assistedZone || closest;
    }
    if (!seatedZone.value && currentRoom && !isTransitioning.value && !isOverlayOpen.value) {
      const productZone = currentRoom.resolveProductInteraction?.(camera, playerEyePos);
      if (productZone && (!closest || closest.type === 'product-sale')) closest = productZone;
    }
    if (!seatedZone.value && !isTransitioning.value && !isOverlayOpen.value) {
      const secretZone = currentRoomRuntime?.resolveSecretInteraction?.();
      if (secretZone) closest = secretZone;
    }
    nearbyZone.value = closest;

    if (currentRoom?.stairPortals?.length && !isTransitioning.value && !seatedZone.value) {
      let maxFade = 0;
      const refX = isThirdPerson ? playerEyePos.x : camera.position.x;
      const refZ = isThirdPerson ? playerEyePos.z : camera.position.z;
      const feetY = (isThirdPerson ? playerEyePos.y : camera.position.y) - EYE_HEIGHT;

      for (const sp of currentRoom.stairPortals) {
        const inX = refX >= sp.minX && refX <= sp.maxX;
        const inY = feetY >= (sp.minY ?? 0);
        if (inX && inY) {
          const t = THREE.MathUtils.clamp((refZ - sp.startZ) / (sp.triggerZ - sp.startZ), 0, 1);
          if (t > maxFade) maxFade = t;
          if (t >= 1) {
            stairFadeOpacity.value = 1;
            loadRoom(sp.targetRoomId, { fromRoomId: currentRoom.id, useFade: true });
            break;
          }
        }
      }
      if (!isTransitioning.value) stairFadeOpacity.value = maxFade;
    } else if (!isTransitioning.value && stairFadeOpacity.value !== 0) {
      stairFadeOpacity.value = 0;
    }

    if (showTestDrive.value || !drawFrame(performance.now())) return;
    if (postFx) {
      postFx.composer.render();
    } else {
      renderer.render(scene, camera);
    }
  };
  animate();
});

onUnmounted(() => {
  stopNpcVoice();
  sceneDisposed = true;
  closeLobbyGameGuide();
  isTransitioning.value = false;
  roomLoadSeq++;
  currentRoomRuntime?.dispose();
  currentRoomRuntime = null;
  cancelAnimationFrame(animationId);
  cleanupHudTimers();
  window.removeEventListener('casino:hud-sync', onExternalHudSync);
  window.removeEventListener('casino:switch-room', onSwitchRoomEvent);
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('mousemove', onFreeLookMouseMove);
  window.removeEventListener('blur', exitThirdPerson);
  window.removeEventListener('resize', handleResize);
  if (currentRoomGroup) {
    scene?.remove(currentRoomGroup);
    disposeRoomGroup(currentRoomGroup);
  }
  playerAvatar?.dispose();
  localChatBubble?.dispose();
  localChatBubble = null;

  lobbySocket?.disconnect();
  lobbySocket = null;
  chatSocket.value = null;
  remoteSkillEffects?.dispose();
  combatAudio?.dispose();
  combatShake?.cancel();
  remotePlayers?.dispose();
  remotePlayers = null;
  playerAvatar = null;
  controls?.dispose();
  stopGraphics?.();
  postFx?.dispose();
  renderer?.dispose();
  if (clearCacheOnExit) {
    disposeRoomGroup(scene);
    clearRoomModelCache();
    renderer?.forceContextLoss();
  }
});
</script>

<style scoped>
.inventory-shortcut { position: fixed; top: 78px; left: 18px; z-index: 15; border: 1px solid #9b814b; border-radius: 8px; background: #12191ee8; color: #eed49b; padding: 8px 12px; cursor: pointer; font-weight: 700; }
.inventory-shortcut kbd { background: #d8b65f; color: #22190c; border-radius: 4px; padding: 2px 6px; margin-right: 6px; }
.stair-fade-overlay {
  position: fixed;
  inset: 0;
  background: #000;
  pointer-events: none;
  z-index: 45;
  transition: opacity 0.06s linear;
}
.casino-container {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background-color: #0b0b10;
}
.loading-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(13, 13, 18, 0.9);
  color: #f5d78e;
  font-size: 1.15rem;
  font-weight: bold;
  z-index: 30;
}
.transition-overlay {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #07070c;
  color: #f8e3a1;
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: 2px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.22s ease;
  z-index: 50;
}
.transition-overlay.active {
  opacity: 1;
  pointer-events: auto;
}
.zone-banner {
  position: fixed;
  top: 74px;
  left: 50%;
  transform: translateX(-50%);
  padding: 6px 18px;
  background: rgba(12, 14, 20, 0.78);
  color: #f8e3a1;
  border: 1px solid rgba(212, 175, 55, 0.5);
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 1px;
  backdrop-filter: blur(4px);
  pointer-events: none;
  z-index: 25;
}
.crosshair {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 6px;
  height: 6px;
  background: rgba(255, 255, 255, 0.7);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
  z-index: 10;
}
 .elevator-confirm { width: min(400px, calc(100vw - 36px)); box-sizing: border-box; padding: 24px; background: #151918; color: #f4e3ba; border: 1px solid #c5a66a; border-radius: 13px; box-shadow: 0 15px 64px #0008; }
.elevator-confirm::backdrop { background: #070905b8; }
.elevator-confirm h2 { margin: 0 0 10px; }
.elevator-confirm p { color: #ded8c7; }
.elevator-confirm footer { display: flex; justify-content: flex-end; gap: 8px; }
.elevator-confirm button { padding: 8px 12px; border: 1px solid #b99b64; border-radius: 6px; background: #252b24; color: #f4e3ba; cursor: pointer; }
.elevator-confirm button:last-child { background: #c4a568; color: #1b1b13; }
.elevator-fade { position: fixed; inset: 0; z-index: 10000; background: #070806; pointer-events: auto; }
</style>
