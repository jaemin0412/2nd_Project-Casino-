export const vipLoungeStaffModels = {
  // 입구 컨시어지 스태프 2명
  staff1: { file: '서있는 남자 웨이터.glb', pos: [4.6, 0, 5.2], rotY: -0.6, targetHeight: 2.1, snapBottomY: 0, anim: { type: 'idle' } },
  staff2: { file: '노트든 서있는 여직원.glb', pos: [-4.6, 0, 5.2], rotY: 0.6, targetHeight: 2.0, snapBottomY: 0, anim: { type: 'idle' } },

  // 홀 좌측 순찰 웨이터
  waiterLeft: {
    file: '노트든 서있는 여직원.glb',
    pos: [-6.5, 0, 3.8],
    rotY: 0,
    targetHeight: 1.76,
    snapBottomY: 0,
    anim: {
      type: 'patrol',
      points: [
        [-6.5, 3.8],
        [-6.5, -6.5],
        [-4.2, -6.5],
        [-4.2, 3.8],
      ],
      speed: 0.9,
    },
  },

  // 홀 우측 순찰 웨이터
  waiterRight: {
    file: '서있는 남자 웨이터.glb',
    pos: [5.2, 0, -6.5],
    rotY: 0,
    targetHeight: 1.84,
    snapBottomY: 0,
    anim: {
      type: 'patrol',
      points: [
        [5.2, -6.5],
        [5.2, 3.8],
        [7.2, 3.8],
        [7.2, -6.5],
      ],
      speed: 0.95,
    },
  },

  // 4. 무대 위 가수 (공연장 -0.25 하향에 맞춰 1.12 -> 0.87 적용)
  singer: { file: '공연장가수.glb', pos: [-11.5, 0, -1.5], rotY: Math.PI / 2, targetHeight: 2.05, snapBottomY: 0.80, anim: { type: 'idle' } },
  // 공연장 옆 피아노 연주자
  pianist: { file: '피아노연주자.glb', pos: [-10.4, 0, -7.2], rotY: Math.PI / 3, targetHeight: 1.85, snapBottomY: 0, anim: { type: 'idle' } },

  // 5. 바텐더 2명 (바 카운터 z: -11.0 바로 뒤 z: -11.8 배치)
  bartenderMale: { file: '남자바텐더.glb', pos: [-1.2, 0, -11.8], rotY: 0, targetHeight: 2.12, snapBottomY: 0.2, anim: { type: 'idle' } },
  bartenderFemale: { file: '여자바텐더.glb', pos: [1.2, 0, -11.8], rotY: 0, targetHeight: 2.02, snapBottomY: 0.2, anim: { type: 'idle' } },

  // 전시용차 옆 레이싱 모델
  racingModel: { file: '레이싱모델.glb', pos: [6.8, 0, 9.2], rotY: -Math.PI / 6, targetHeight: 2.05, snapBottomY: 0, anim: { type: 'idle' } },
};