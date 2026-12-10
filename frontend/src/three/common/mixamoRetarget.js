import * as THREE from 'three';

/**
 * Ready Player Me GLB 내부 Bone 목록을 기준으로
 * Mixamo (mixamorig:BoneName) 트랙명을 타겟 모델의 Bone 이름으로 매핑하고
 * 초기 본 회전을 보정하여 누움/뒤틀림을 방지합니다.
 */
export function retargetMixamoClip(sourceClip, targetRoot, clipName) {
  const boneMap = new Map();
  const restQuatMap = new Map();

  targetRoot.traverse((obj) => {
    if (obj.isBone || obj.type === 'Bone') {
      const cleanName = obj.name.toLowerCase().replace(/_\d+$/, '');
      boneMap.set(cleanName, obj.name);
      boneMap.set(obj.name.toLowerCase(), obj.name);
      restQuatMap.set(obj.name, obj.quaternion.clone());
    }
  });

  const tracks = [];

  for (const track of sourceClip.tracks) {
    const dotIdx = track.name.indexOf('.');
    if (dotIdx === -1) continue;

    const rawNode = track.name.slice(0, dotIdx);
    const propPart = track.name.slice(dotIdx); // ".quaternion", ".position", ".scale"

    const stripped = rawNode.replace(/^mixamorig:/i, '').replace(/^mixamorig/i, '');

    // 루트 위치 이동(Hips.position)은 월드 이동과 겹치므로 제외
    if (/^hips$/i.test(stripped) && propPart === '.position') {
      continue;
    }

    // 회전(quaternion) 트랙은 초기 본 회전(restQuaternion)과 곱해 자세 붕괴 방지
    if (propPart === '.quaternion' && track instanceof THREE.QuaternionKeyframeTrack) {
      const targetBoneName =
        boneMap.get(stripped.toLowerCase()) ||
        boneMap.get(rawNode.toLowerCase());

      if (!targetBoneName) continue;

      const restQuat = restQuatMap.get(targetBoneName);
      if (!restQuat) continue;

      const values = track.values.slice();
      const qAnim = new THREE.Quaternion();
      const qOut = new THREE.Quaternion();

      for (let i = 0; i < values.length; i += 4) {
        qAnim.set(values[i], values[i + 1], values[i + 2], values[i + 3]).normalize();
        qOut.copy(restQuat).multiply(qAnim).normalize();
        values[i] = qOut.x;
        values[i + 1] = qOut.y;
        values[i + 2] = qOut.z;
        values[i + 3] = qOut.w;
      }

      tracks.push(
        new THREE.QuaternionKeyframeTrack(
          `${targetBoneName}.quaternion`,
          track.times.slice(),
          values
        )
      );
    }
  }

  return new THREE.AnimationClip(clipName || sourceClip.name, sourceClip.duration, tracks);
}