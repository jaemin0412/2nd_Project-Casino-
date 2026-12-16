export const vipLoungeStaffModels = {
  // 입구 컨시어지 스태프 2명
  staff1: { file: '서있는 남자 웨이터.glb', pos: [5.4, 0, 12.2], rotY: -0.6, targetHeight: 2.1, snapBottomY: 0, anim: { type: 'idle' } },
  staff2: { file: '노트든 서있는 여직원.glb', pos: [-5.4, 0, 12.2], rotY: 0.6, targetHeight: 2.0, snapBottomY: 0, anim: { type: 'idle' } },

  // 홀 좌·우 순찰 웨이터
  waiterLeft: {
    file: '노트든 서있는 여직원.glb',
    pos: [-10.2, 0, 3.8],
    rotY: 0,
    targetHeight: 1.76,
    snapBottomY: 0,
    anim: {
      type: 'patrol',
      points: [
        [-10.2, 3.8],
        [-10.2, -7.8],
        [-8.8, -7.8],
        [-8.8, 3.8],
      ],
      speed: 0.9,
    },
  },
  waiterRight: {
    file: '서있는 남자 웨이터.glb',
    pos: [8.8, 0, -7.8],
    rotY: 0,
    targetHeight: 1.84,
    snapBottomY: 0,
    anim: {
      type: 'patrol',
      points: [
        [8.8, -7.8],
        [8.8, 2.5],
        [9.8, 2.5],
        [9.8, -7.8],
      ],
      speed: 0.95,
    },
  },

  // 공연장 가수 (카리나 3D 모델로 교체 — 파일명은 /models/ 폴더의 실제 GLB 파일명으로 맞추세요)
  // 공연장 가수 (santa_karina.glb — 모션 재생 활성화)
  singer: {
    file: 'santa_karina.glb',
    pos: [-17.15, 0, -1.5],
    rotY: Math.PI / 2,
    targetHeight: 2.45,
    snapBottomY: 0.96,
    anim: { type: 'dance' },
  },

  // 피아노 연주자 & 뒤쪽 밴드 세션 + 앞쪽 코러스(사잇공간 확보로 한눈에 보이게 배치)
  pianist: {
    file: '피아노연주자.glb',
    pos: [-15.4, 0, -8.8],
    rotY: Math.PI / 3,
    targetHeight: 1.85,
    snapBottomY: 0,
  },
  bandSession1: {
    file: 'band.glb',
    pos: [-17.2, 0, -10.8],
    rotY: Math.PI / 2.3,
    targetHeight: 1.9,
    snapBottomY: 0,
  },
  bandSession2: {
    file: 'band.glb',
    pos: [-17.2, 0, -6.8],
    rotY: Math.PI / 2.1,
    targetHeight: 1.9,
    snapBottomY: 0,
  },
  // 코러스 4명 (singer.glb x4 — 밴드 세션 바로 오른쪽 라인에 배치)
  chorus1: {
    file: 'singer.glb',
    pos: [-13.4, 0, -10.8],
    rotY: Math.PI / 2,
    targetHeight: 1.82,
    snapBottomY: 0,
  },
  chorus2: {
    file: 'singer.glb',
    pos: [-13.1, 0, -9.4],
    rotY: Math.PI / 2,
    targetHeight: 1.82,
    snapBottomY: 0,
  },
  chorus3: {
    file: 'singer.glb',
    pos: [-13.1, 0, -8.0],
    rotY: Math.PI / 2,
    targetHeight: 1.82,
    snapBottomY: 0,
  },
  chorus4: {
    file: 'singer.glb',
    pos: [-13.4, 0, -6.6],
    rotY: Math.PI / 2,
    targetHeight: 1.82,
    snapBottomY: 0,
  },

  // 바텐더 2명
  bartenderMale: { file: '남자바텐더.glb', pos: [-1.4, 0, -15.85], rotY: 0, targetHeight: 2.0, snapBottomY: 0, anim: { type: 'idle' } },
  bartenderFemale: { file: '여자바텐더.glb', pos: [1.4, 0, -15.85], rotY: 0, targetHeight: 1.95, snapBottomY: 0, anim: { type: 'idle' } },

  // 전시용차(14.5, 10.5) 턴테이블 바깥 포즈 모델 & 라운지 전역 워킹 모델 6명
  carPoseModel: { file: '레이싱모델.glb', pos: [11.2, 0, 11.4], rotY: -Math.PI / 3, targetHeight: 2.0, snapBottomY: 0, anim: { type: 'idle' } },
  racingModel1: {
    file: 'racingmodel1.glb',
    pos: [-6.4, 0, 4.2],
    rotY: 0,
    targetHeight: 2.05,
    snapBottomY: 0,
    anim: {
      type: 'patrol',
      points: [
        [-6.4, 4.2],
        [-6.4, 11.8],
        [-5.4, 11.8],
        [-5.4, 4.2],
      ],
      speed: 0.85,
    },
  },
  racingModel2: {
    file: 'racingmodel2.glb',
    pos: [-12.0, 0, -9.2],
    rotY: 0,
    targetHeight: 2.05,
    snapBottomY: 0,
    anim: {
      type: 'patrol',
      points: [
        [-12.0, -9.2],
        [-5.2, -9.2],
        [-5.2, -6.8],
        [-12.0, -6.8],
      ],
      speed: 0.85,
    },
  },
  racingModel3: {
    file: 'racingmodel1.glb',
    pos: [5.2, 0, -9.2],
    rotY: 0,
    targetHeight: 2.05,
    snapBottomY: 0,
    anim: {
      type: 'patrol',
      points: [
        [5.2, -9.2],
        [10.4, -9.2],
        [10.4, -6.8],
        [5.2, -6.8],
      ],
      speed: 0.85,
    },
  },
  racingModel4: {
    file: 'racingmodel2.glb',
    pos: [-3.8, 0, -9.5],
    rotY: 0,
    targetHeight: 2.05,
    snapBottomY: 0,
    anim: {
      type: 'patrol',
      points: [
        [-3.8, -9.5],
        [3.8, -9.5],
        [3.8, -7.2],
        [-3.8, -7.2],
      ],
      speed: 0.85,
    },
  },
  racingModel5: {
    file: 'racingmodel1.glb',
    pos: [-13.2, 0, 4.5],
    rotY: 0,
    targetHeight: 2.05,
    snapBottomY: 0,
    anim: {
      type: 'patrol',
      points: [
        [-13.2, 4.5],
        [-13.2, 11.8],
        [-8.5, 11.8],
        [-8.5, 4.5],
      ],
      speed: 0.85,
    },
  },
  racingModel6: {
    file: 'racingmodel2.glb',
    pos: [5.4, 0, 4.2],
    rotY: 0,
    targetHeight: 2.05,
    snapBottomY: 0,
    anim: {
      type: 'patrol',
      points: [
        [5.4, 4.2],
        [6.4, 4.2],
        [6.4, 11.8],
        [5.4, 11.8],
      ],
      speed: 0.85,
    },
  },

  // guard & attendant 5명 + 라운지 VIP 게스트
  guard1: { file: 'guard.glb', pos: [-2.4, 0, 16.0], rotY: Math.PI, targetHeight: 1.95, snapBottomY: 0, anim: { type: 'idle' } },
  guard2: { file: 'guard.glb', pos: [2.4, 0, 16.0], rotY: Math.PI, targetHeight: 1.95, snapBottomY: 0, anim: { type: 'idle' } },
  guard3: { file: 'guard.glb', pos: [11.4, 0, -16.2], rotY: 0, targetHeight: 1.95, snapBottomY: 0, anim: { type: 'idle' } },
  attendant1: { file: 'attendant.glb', pos: [-4.2, 0, -12.4], rotY: 0.3, targetHeight: 1.85, snapBottomY: 0, anim: { type: 'idle' } },
  attendant2: { file: 'attendant.glb', pos: [4.2, 0, -12.4], rotY: -0.3, targetHeight: 1.85, snapBottomY: 0, anim: { type: 'idle' } },
  poolGuest1: { file: 'richman.glb', pos: [-0.2, 0, 1.8], rotY: Math.PI, targetHeight: 1.88, snapBottomY: 0, anim: { type: 'idle' } },
};