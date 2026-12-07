import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

/**
 * public/models/*.glb 파일을 안전하게 불러와 크기·바닥·그림자·애니메이션을 자동 세팅합니다.
 * 파일이 없으면 에러를 내지 않고 null을 반환합니다.
 */
export async function loadGLBModel(
  url,
  {
    targetHeight = 1.8,
    position = [0, 0, 0],
    rotationY = 0,
    castShadow = true,
    receiveShadow = true,
  } = {}
) {
  // 파일 존재 여부 먼저 확인 (Vite 개발 서버의 index.html 폴백 방지)
  try {
    const head = await fetch(url, { method: 'HEAD' });
    const contentType = head.headers.get('content-type') || '';
    if (!head.ok || contentType.includes('text/html')) {
      return null;
    }
  } catch {
    return null;
  }

  return new Promise((resolve) => {
    loader.load(
      url,
      (gltf) => {
        const root = new THREE.Group();
        const model = gltf.scene;

        // 1) 모델 원본 크기 계산 후 targetHeight에 맞춰 자동 스케일링
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);

        if (size.y > 0) {
          const scale = targetHeight / size.y;
          model.scale.setScalar(scale);
        }

        // 2) 스케일 적용 후 X/Z 중앙 정렬 & 바닥(min.y)을 0에 밀착
        const scaledBox = new THREE.Box3().setFromObject(model);
        const center = new THREE.Vector3();
        scaledBox.getCenter(center);

        model.position.x -= center.x;
        model.position.z -= center.z;
        model.position.y -= scaledBox.min.y;

        // 3) 모든 메시 그림자 활성화
        model.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = castShadow;
            obj.receiveShadow = receiveShadow;
          }
        });

        root.add(model);
        root.position.set(position[0], position[1], position[2]);
        root.rotation.y = rotationY;

        // 4) 내장 애니메이션(Mixamo Idle 등)이 있으면 자동 재생
        let mixer = null;
        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(model);
          const action = mixer.clipAction(gltf.animations[0]);
          action.play();
        }

        resolve({ group: root, mixer });
      },
      undefined,
      (err) => {
        console.warn(`[ModelLoader] ${url} 로드 실패:`, err);
        resolve(null);
      }
    );
  });
}