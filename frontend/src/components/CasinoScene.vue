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
  </div>

  <CasinoHudOverlay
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
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ROOMS, DEFAULT_ROOM_ID } from '../three/rooms';
import { buildRoomShell, disposeRoomGroup } from '../three/common/roomHelpers';
import { loadRoomModels, clearRoomModelCache } from '../three/common/modelLoader';
import { collectRoomNpcs, updateRoomNpcs } from '../three/common/npcMotion.js';
import { collectRoomColliders, resolvePlayerCollision } from '../three/common/collision.js';
import { createPostProcessing, enhanceRoomGraphics } from '../three/common/graphicsEnhance.js';
import { useCasinoHud } from '../composables/useCasinoHud.js';
import CasinoHudOverlay from './CasinoHudOverlay.vue';

const props = defineProps({ restoreView: Object });
const emit = defineEmits(['open-game', 'hud-updated']);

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
const transitionLabel = ref('');
const nearbyZone = ref(null);
const seatedZone = ref(null);
const isGameModalOpen = ref(false);
const currentZoneBanner = ref('MAIN LOBBY');
const isThirdPersonView = ref(false);

const isOverlayOpen = computed(
  () => isGameModalOpen.value || isLoginModalOpen.value || isTransitioning.value
);

// Three.js 엔진 상태
let scene, camera, renderer, controls, animationId;
let postFx = null;
let currentRoom = null;
let currentRoomGroup = null;
let currentRoomRuntime = null;
let roomLoadSeq = 0;
let playerAvatar = null;
let isThirdPerson = false;
let roomColliders = null;

const walkableMeshes = [];
const roomNpcs = [];

const EYE_HEIGHT = 1.7;
const GRAVITY = 38.0;
const JUMP_FORCE = 9.5;
const MOVE_SPEED = 7.2;
const THIRD_PERSON_DIST = 3.0;

let velocityY = 0;
let isGrounded = true;
const moveState = { forward: false, backward: false, left: false, right: false };
const raycaster = new THREE.Raycaster();
const downDir = new THREE.Vector3(0, -1, 0);
const camDir = new THREE.Vector3();
const clock = new THREE.Clock();
const savedStandPos = new THREE.Vector3();
const seatTargetPos = new THREE.Vector3();
const savedFirstPersonPos = new THREE.Vector3();

const resetMoveState = () => {
  moveState.forward = false;
  moveState.backward = false;
  moveState.left = false;
  moveState.right = false;
};

const openLoginModal = () => {
  loginError.value = '';
  exitThirdPerson();
  isLoginModalOpen.value = true;
  resetMoveState();
  controls?.unlock();
};

const closeLoginModal = () => {
  isLoginModalOpen.value = false;
};

const createPlayerAvatar = () => {
  const group = new THREE.Group();
  const suitMat = new THREE.MeshStandardMaterial({ color: 0x1a1c26, roughness: 0.6 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.5 });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.4 });

  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  const legGeo = new THREE.CylinderGeometry(0.11, 0.09, 0.85, 12);
  legGeo.translate(0, -0.425, 0);

  const leftLeg = new THREE.Mesh(legGeo, suitMat);
  leftLeg.position.set(-0.14, 0.85, 0);
  const rightLeg = new THREE.Mesh(legGeo, suitMat);
  rightLeg.position.set(0.14, 0.85, 0);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.24), suitMat);
  torso.position.set(0, 1.15, 0);
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 0.25), shirtMat);
  shirt.position.set(0, 1.2, 0.01);
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.26), tieMat);
  tie.position.set(0, 1.18, 0.02);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), skinMat);
  head.position.set(0, 1.64, 0);

  bodyRoot.add(leftLeg, rightLeg, torso, shirt, tie, head);
  group.userData = { bodyRoot, leftLeg, rightLeg };
  group.visible = false;
  return group;
};

const setAvatarPose = (isSeated) => {
  if (!playerAvatar?.userData) return;
  const { bodyRoot, leftLeg, rightLeg } = playerAvatar.userData;
  leftLeg.rotation.x = isSeated ? -Math.PI / 2 : 0;
  rightLeg.rotation.x = isSeated ? -Math.PI / 2 : 0;
  bodyRoot.position.y = isSeated ? -0.35 : 0;
};

const enterThirdPerson = () => {
  if (isThirdPerson || !camera) return;
  isThirdPerson = true;
  isThirdPersonView.value = true;
  savedFirstPersonPos.copy(seatedZone.value ? seatTargetPos : camera.position);

  if (playerAvatar) {
    if (seatedZone.value) {
      setAvatarPose(true);
      playerAvatar.position.set(seatTargetPos.x, 0, seatTargetPos.z);
      const dx = seatedZone.value.lookAt[0] - seatTargetPos.x;
      const dz = seatedZone.value.lookAt[2] - seatTargetPos.z;
      playerAvatar.rotation.y = Math.atan2(dx, dz);
    } else {
      setAvatarPose(false);
      const feetY = Math.max(0, savedFirstPersonPos.y - EYE_HEIGHT);
      playerAvatar.position.set(savedFirstPersonPos.x, feetY, savedFirstPersonPos.z);
      camera.getWorldDirection(camDir);
      playerAvatar.rotation.y = Math.atan2(camDir.x, camDir.z);
    }
    playerAvatar.visible = true;
  }
};

const exitThirdPerson = () => {
  if (!isThirdPerson) return;
  isThirdPerson = false;
  isThirdPersonView.value = false;
  if (camera) camera.position.copy(savedFirstPersonPos);
  if (playerAvatar) playerAvatar.visible = false;
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const loadRoom = async (roomId, { fromRoomId = null, useFade = true } = {}) => {
  const nextRoom = ROOMS[roomId] || ROOMS[DEFAULT_ROOM_ID];
  if (!nextRoom || !scene || !camera) return;

  const mySeq = ++roomLoadSeq;
  exitThirdPerson();
  resetMoveState();
  seatedZone.value = null;
  nearbyZone.value = null;
  stairFadeOpacity.value = 0;

  if (useFade) {
    transitionLabel.value = nextRoom.bannerName;
    isTransitioning.value = true;
    await wait(220);
  }

  currentRoomRuntime?.dispose();
  currentRoomRuntime = null;

  if (currentRoomGroup) {
    scene.remove(currentRoomGroup);
    disposeRoomGroup(currentRoomGroup);
    currentRoomGroup = null;
  }
  walkableMeshes.length = 0;
  roomNpcs.length = 0;

  const roomGroup = new THREE.Group();
  roomGroup.name = nextRoom.id;

  buildRoomShell(roomGroup, walkableMeshes, {
    ...nextRoom.size,
    ...(nextRoom.theme || {}),
  });

  (nextRoom.lights || []).forEach((l) => {
    const light = new THREE.PointLight(l.color, l.intensity, l.distance || 24);
    light.position.set(...l.pos);
    if (l.castShadow) light.castShadow = true;
    roomGroup.add(light);
  });

  nextRoom.buildInterior?.(roomGroup, walkableMeshes);

  loadingLabel.value = `${nextRoom.bannerName} 로딩 중...`;
  loadingProgress.value = 0;
  await loadRoomModels(roomGroup, nextRoom.models || [], (pct) => {
    if (mySeq === roomLoadSeq) loadingProgress.value = pct;
  });

  if (mySeq !== roomLoadSeq) {
    disposeRoomGroup(roomGroup);
    return;
  }

  collectRoomNpcs(roomGroup, roomNpcs);
  roomColliders = collectRoomColliders(roomGroup, walkableMeshes, nextRoom);
  enhanceRoomGraphics(roomGroup, renderer);

  scene.add(roomGroup);
  currentRoomGroup = roomGroup;
  currentRoom = nextRoom;
  currentRoomRuntime = nextRoom.createRuntime?.({ group: roomGroup, camera }) || null;
  currentZoneBanner.value = nextRoom.bannerName;

  // VIP 라운지 입장 시 실시간 랭킹 보드 API 연동 & 30초 자동 갱신
  if (nextRoom.id.toLowerCase().includes('vip')) {
    startVipRankingSync();
  } else {
    stopVipRankingSync();
  }

  const returnOverride = fromRoomId ? nextRoom.returnSpawns?.[fromRoomId] : null;
  const spawnPos = returnOverride?.pos || nextRoom.spawnPos || [0, EYE_HEIGHT, 4];
  const spawnLookAt = returnOverride?.lookAt || nextRoom.spawnLookAt || [0, 1.5, 0];

  camera.position.set(...spawnPos);
  camera.lookAt(...spawnLookAt);
  velocityY = 0;
  isGrounded = true;
  loadingProgress.value = 100;

  if (useFade) {
    await wait(120);
    isTransitioning.value = false;
  }
};

const resumeWalk = () => {
  isGameModalOpen.value = false;
  resetMoveState();
  refreshHud();
  try { controls?.lock(); } catch {}
};

const pauseWalk = () => {
  exitThirdPerson();
  isGameModalOpen.value = true;
  resetMoveState();
  controls?.unlock();
};

const goToRoom = (roomId) => loadRoom(roomId, { fromRoomId: currentRoom?.id || null, useFade: true });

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

defineExpose({ resumeWalk, pauseWalk, refreshHud, goToRoom, captureView, prepareForGameExit });

const sitOnSeat = (zone) => {
  if (!zone || !camera) return;
  exitThirdPerson();
  savedStandPos.copy(camera.position);
  seatTargetPos.set(...zone.sitPos);
  seatedZone.value = zone;
  resetMoveState();
  velocityY = 0;
  camera.position.copy(seatTargetPos);
  camera.lookAt(...zone.lookAt);
  try { controls?.lock(); } catch {}
};

const standUpFromSeat = () => {
  if (!seatedZone.value || !camera) return;
  exitThirdPerson();
  camera.position.copy(savedStandPos);
  velocityY = 0;
  isGrounded = true;
  seatedZone.value = null;
};

const triggerOpenGame = (zone) => {
  if (!zone) return;
  exitThirdPerson();
  isGameModalOpen.value = true;
  resetMoveState();
  controls?.unlock();
  emit('open-game', zone.id);
};

const handleInteract = (zone) => {
  if (!zone || isTransitioning.value) return;
  if (zone.type === 'seat') {
    sitOnSeat(zone);
  } else if (zone.type === 'portal') {
    loadRoom(zone.id, { fromRoomId: currentRoom?.id || null, useFade: true });
  } else if (zone.type === 'vending') {
    const drinks = ['아이스 아메리카노 ☕', 'VIP 샴페인 🥂', '에너지 드링크 ⚡', '스파클링 워터 🫧'];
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
    showHudNotice(`VIP 바텐더가 ${cocktails[Math.floor(Math.random() * cocktails.length)]}을(를) 서빙했습니다!`);
  } else if (zone.type === 'photo-zone') {
    showHudNotice('📸 AUREUM VIP 스카이 야경 포토존에서 기념 촬영을 완료했습니다!');
  } else if (zone.type === 'doorman') {
    showHudNotice('🎩 도어맨: "AUREUM에 오신 것을 환영합니다! 1층 메인 홀과 2층 VIP 라운지를 즐겨보세요."');
  } else if (zone.type === 'reception') {
    showHudNotice('🛎️ 컨시어지: "오늘의 VIP 랭킹과 잭팟 현황은 2층 라운지 보드에서 실시간 확인 가능합니다."');
  } else if (zone.type === 'display-car') {
    const specs = [
      'AUREUM EDITION HYPERCAR — V12 6.5L 자연흡기 / 780마력 🏎️',
      'VIP 시즌 랭킹 1위 특별 전시 차량 (로즈 골드 메탈릭 한정판) ✨',
      '제로백 2.8초 · 최고 속도 355km/h 하이퍼카 🏁',
    ];
    showHudNotice(specs[Math.floor(Math.random() * specs.length)]);
  } else {
    triggerOpenGame(zone);
  }
};

const onKeyDown = (e) => {
  if (isOverlayOpen.value) return;
  if (e.code === 'KeyV' && !e.repeat) return enterThirdPerson();

  if (seatedZone.value) {
    if ((e.code === 'KeyE' || e.code === 'Space') && !e.repeat) {
      e.preventDefault();
      standUpFromSeat();
    }
    return;
  }

  if (e.code === 'KeyW') moveState.forward = true;
  if (e.code === 'KeyS') moveState.backward = true;
  if (e.code === 'KeyA') moveState.left = true;
  if (e.code === 'KeyD') moveState.right = true;
  if (e.code === 'Space' && !e.repeat && isGrounded && controls?.isLocked) {
    velocityY = JUMP_FORCE;
    isGrounded = false;
  }
  if (e.code === 'KeyE' && !e.repeat && nearbyZone.value) {
    handleInteract(nearbyZone.value);
  }
};

const onKeyUp = (e) => {
  if (e.code === 'KeyV') return exitThirdPerson();
  if (e.code === 'KeyW') moveState.forward = false;
  if (e.code === 'KeyS') moveState.backward = false;
  if (e.code === 'KeyA') moveState.left = false;
  if (e.code === 'KeyD') moveState.right = false;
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

onMounted(() => {
  refreshHud();
  window.addEventListener('casino:hud-sync', onExternalHudSync);

  const width = containerRef.value.clientWidth;
  const height = containerRef.value.clientHeight;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0b10);
  scene.fog = new THREE.FogExp2(0x0b0b10, 0.011);

  camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 120);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  pmremGenerator.dispose();

  postFx = createPostProcessing(renderer, scene, camera, width, height);
  containerRef.value.appendChild(renderer.domElement);

  controls = new PointerLockControls(camera, renderer.domElement);
  renderer.domElement.addEventListener('click', () => {
    if (!isOverlayOpen.value) controls.lock();
  });

  scene.add(new THREE.HemisphereLight(0xffeeb1, 0x241616, 1.15));
  playerAvatar = createPlayerAvatar();
  scene.add(playerAvatar);

  const params = new URLSearchParams(window.location.search);
  const startRoomId = ROOMS[props.restoreView?.roomId]
    ? props.restoreView.roomId
    : ROOMS[params.get('room')]
      ? params.get('room')
      : DEFAULT_ROOM_ID;

  loadRoom(startRoomId, { useFade: false }).then(() => {
    if (sceneDisposed || !props.restoreView || currentRoom?.id !== props.restoreView.roomId) return;
    camera.position.fromArray(props.restoreView.position);
    camera.quaternion.fromArray(props.restoreView.quaternion);
    if (props.restoreView.seatId) {
      seatedZone.value = currentRoom.seats?.find((s) => s.id === props.restoreView.seatId) || null;
      seatTargetPos.copy(camera.position);
    }
  });

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', exitThirdPerson);
  window.addEventListener('resize', handleResize);

  const animate = () => {
    animationId = requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);

    if (isThirdPerson) {
      camera.getWorldDirection(camDir);
      const focusY = seatedZone.value ? seatTargetPos.y : savedFirstPersonPos.y - 0.15;
      let camX = savedFirstPersonPos.x - camDir.x * THIRD_PERSON_DIST;
      let camY = Math.max(0.4, focusY - camDir.y * THIRD_PERSON_DIST);
      let camZ = savedFirstPersonPos.z - camDir.z * THIRD_PERSON_DIST;

      if (currentRoom) {
        const halfW = currentRoom.size.width / 2 - 0.5;
        const halfD = currentRoom.size.depth / 2 - 0.5;
        camX = THREE.MathUtils.clamp(camX, -halfW, halfW);
        camZ = THREE.MathUtils.clamp(camZ, -halfD, halfD);
      }
      camera.position.set(camX, camY, camZ);
    } else if (seatedZone.value) {
      camera.position.lerp(seatTargetPos, Math.min(1, delta * 10));
    } else if (controls.isLocked && !isOverlayOpen.value && currentRoom) {
      const moveZ = Number(moveState.forward) - Number(moveState.backward);
      const moveX = Number(moveState.right) - Number(moveState.left);
      controls.moveForward(moveZ * MOVE_SPEED * delta);
      controls.moveRight(moveX * MOVE_SPEED * delta);

      const halfW = currentRoom.size.width / 2 - 0.85;
      const halfD = currentRoom.size.depth / 2 - 0.85;
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -halfW, halfW);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -halfD, halfD);

      currentRoom.clampPosition?.(camera.position, EYE_HEIGHT);
      resolvePlayerCollision(camera.position, roomColliders);

      raycaster.set(camera.position, downDir);
      const hits = raycaster.intersectObjects(walkableMeshes, false);
      const groundY = hits.length > 0 ? hits[0].point.y : 0;

      velocityY -= GRAVITY * delta;
      camera.position.y += velocityY * delta;

      const feetY = camera.position.y - EYE_HEIGHT;
      if (velocityY <= 0 && feetY <= groundY + 0.05) {
        camera.position.y = groundY + EYE_HEIGHT;
        velocityY = 0;
        isGrounded = true;
      } else if (isGrounded && velocityY <= 0 && feetY - groundY > 0 && feetY - groundY <= 0.45) {
        camera.position.y = groundY + EYE_HEIGHT;
        velocityY = 0;
      } else if (feetY > groundY + 0.05) {
        isGrounded = false;
      }
    }

    updateRoomNpcs(roomNpcs, camera, delta, clock.elapsedTime);
    currentRoomRuntime?.update(delta);

    let closest = null;
    let minDist = Infinity;
    if (!seatedZone.value && !isThirdPerson && currentRoom && !isTransitioning.value) {
      const allZones = [...(currentRoom.interactables || []), ...(currentRoom.seats || [])];
      for (const zone of allZones) {
        const dx = camera.position.x - zone.pos[0];
        const dy = camera.position.y - EYE_HEIGHT - (zone.pos[1] || 0);
        const dz = camera.position.z - zone.pos[2];
        if (Math.abs(dy) > 1.8) continue;
        const dist = Math.hypot(dx, dy, dz);
        if (dist <= zone.radius && dist < minDist) {
          minDist = dist;
          closest = zone;
        }
      }
    }
    nearbyZone.value = closest;

    if (currentRoom?.stairPortals?.length && !isTransitioning.value && !seatedZone.value && !isThirdPerson) {
      let maxFade = 0;
      const feetY = camera.position.y - EYE_HEIGHT;
      for (const sp of currentRoom.stairPortals) {
        const inX = camera.position.x >= sp.minX && camera.position.x <= sp.maxX;
        const inY = feetY >= (sp.minY ?? 0);
        if (inX && inY) {
          const t = THREE.MathUtils.clamp((camera.position.z - sp.startZ) / (sp.triggerZ - sp.startZ), 0, 1);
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

    if (postFx) {
      postFx.composer.render();
    } else {
      renderer.render(scene, camera);
    }
  };
  animate();
});

onUnmounted(() => {
  sceneDisposed = true;
  roomLoadSeq++;
  currentRoomRuntime?.dispose();
  currentRoomRuntime = null;
  cancelAnimationFrame(animationId);
  cleanupHudTimers();
  window.removeEventListener('casino:hud-sync', onExternalHudSync);
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('blur', exitThirdPerson);
  window.removeEventListener('resize', handleResize);
  if (currentRoomGroup) {
    scene?.remove(currentRoomGroup);
    disposeRoomGroup(currentRoomGroup);
  }
  if (playerAvatar) scene?.remove(playerAvatar);
  controls?.dispose();
  postFx?.dispose();
  renderer?.dispose();
  if (clearCacheOnExit) {
    disposeRoomGroup(scene);
    if (playerAvatar) disposeRoomGroup(playerAvatar);
    clearRoomModelCache();
    renderer?.forceContextLoss();
  }
});
</script>

<style scoped>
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
</style>