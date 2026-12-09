export const vipLoungeFurnitureModels = {
  // 1. 중앙 대형 라운지 소파 & 테이블 위 샴페인 버킷
  item1: {
    file: '라운지소파.glb',
    pos: [-0.8, 0, -1.5],
    rotY: -Math.PI / 2,
    targetHeight: 1.05,
    snapBottomY: 0,
    noCastShadow: true,
  },
  item12: { file: '샴페인버킷.glb', pos: [-1.85, 0, -1.5], rotY: 0, targetHeight: 0.45, snapBottomY: 0.46 },

  // 4. 좌측 대형 공연장 (바닥 밀착을 위해 -0.25 하향) & 무대 위 마이크 (1.12 -> 0.87)
  item2: {
    file: '공연장.glb',
    pos: [-12.2, 0, -1.5],
    rotY: Math.PI / 2,
    targetHeight: 4.6,
    snapBottomY: -0.60,
    noCastShadow: true,
  },
  item9: { file: '공연장마이크.glb', pos: [-10.8, 0, -1.3], rotY: Math.PI / 2, targetHeight: 1.75, snapBottomY: 0.52 },
  // 뒷벽 와인바 진열장 & 냉장고 4개
  item3: { file: '와인바캐비넷.glb', pos: [0, 0, -13.4], rotY: 0, targetHeight: 3.4, snapBottomY: 0, noCastShadow: true },
  wineFridge1: { file: '와인냉장고.glb', pos: [-3.3, 0, -13.3], rotY: 0, targetHeight: 2.7, snapBottomY: 0, noCastShadow: true },
  wineFridge2: { file: '와인냉장고.glb', pos: [-4.9, 0, -13.3], rotY: 0, targetHeight: 2.7, snapBottomY: 0, noCastShadow: true },
  wineFridge3: { file: '와인냉장고.glb', pos: [3.3, 0, -13.3], rotY: 0, targetHeight: 2.7, snapBottomY: 0, noCastShadow: true },
  wineFridge4: { file: '와인냉장고.glb', pos: [4.9, 0, -13.3], rotY: 0, targetHeight: 2.7, snapBottomY: 0, noCastShadow: true },

  // 5. 바 카운터(z: -11.0, 상판 높이 1.1) 위 위스키잔·와인잔성 & 좌측 샴페인 카트
  item13: { file: '위스키잔세트.glb', pos: [-0.8, 0, -11.0], rotY: 0, targetHeight: 0.28, snapBottomY: 1.1 },
  item14: { file: '와인잔성.glb', pos: [1.6, 0, -11.0], rotY: 0, targetHeight: 0.68, snapBottomY: 1.1 },
  item15: { file: '샴페인카트.glb', pos: [-4.0, 0, -10.5], rotY: 0.4, targetHeight: 1.0, snapBottomY: 0 },

  // 1. 흔들의자 뒤 벽난로 3개만 유지 (나머지 벽난로 모두 제거)
  fireplace1: { file: '벽난로.glb', pos: [-15.2, 0, 5.0], rotY: Math.PI / 2, targetHeight: 2.4, snapBottomY: 0, noCastShadow: true },
  fireplace2: { file: '벽난로.glb', pos: [-15.2, 0, 7.5], rotY: Math.PI / 2, targetHeight: 2.4, snapBottomY: 0, noCastShadow: true },
  fireplace3: { file: '벽난로.glb', pos: [-15.2, 0, 10.0], rotY: Math.PI / 2, targetHeight: 2.4, snapBottomY: 0, noCastShadow: true },

  // 3. 흔들의자 4개 (좌로 90도 회전 -> rotY: Math.PI로 벽난로를 등지게 배치)
  swing1: { file: '동그란 흔들의자.glb', pos: [-12.2, 0, 4.2], rotY: Math.PI, targetHeight: 1.95, snapBottomY: 0 },
  swing2: { file: '동그란 흔들의자.glb', pos: [-12.2, 0, 6.4], rotY: Math.PI, targetHeight: 1.95, snapBottomY: 0 },
  swing3: { file: '동그란 흔들의자.glb', pos: [-12.2, 0, 8.6], rotY: Math.PI, targetHeight: 1.95, snapBottomY: 0 },
  swing4: { file: '동그란 흔들의자.glb', pos: [-12.2, 0, 10.8], rotY: Math.PI, targetHeight: 1.95, snapBottomY: 0 },

  // 소파와 당구대 사이 1인 가죽 소파 6개
  sofaSingle1: { file: '1인용 소파.glb', pos: [3.6, 0, -4.5], rotY: Math.PI / 2, targetHeight: 1.0, snapBottomY: 0 },
  sofaSingle2: { file: '1인용 소파.glb', pos: [3.6, 0, -1.8], rotY: Math.PI / 2, targetHeight: 1.0, snapBottomY: 0 },
  sofaSingle3: { file: '1인용 소파.glb', pos: [3.6, 0, 0.9], rotY: Math.PI / 2, targetHeight: 1.0, snapBottomY: 0 },
  sofaSingle4: { file: '1인용 소파.glb', pos: [6.4, 0, -4.5], rotY: -Math.PI / 2, targetHeight: 1.0, snapBottomY: 0 },
  sofaSingle5: { file: '1인용 소파.glb', pos: [6.4, 0, -1.8], rotY: -Math.PI / 2, targetHeight: 1.0, snapBottomY: 0 },
  sofaSingle6: { file: '1인용 소파.glb', pos: [6.4, 0, 0.9], rotY: -Math.PI / 2, targetHeight: 1.0, snapBottomY: 0 },

  // 우측 리프레시먼트 & 전방 전시용차
  item4: { file: '자판기.glb', pos: [14.6, 0, 3.6], rotY: -Math.PI / 2, targetHeight: 2.1, snapBottomY: 0, noCastShadow: true },
  item5: { file: '쓰레기통.glb', pos: [14.4, 0, 5.6], rotY: -Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  item17: { file: '전시용차.glb', pos: [10.4, 0, 8.8], rotY: -Math.PI / 4, targetHeight: 1.45, snapBottomY: 0 },

  // 출구 포탈 양옆 대형 조각상 2개
  statueLeft: { file: '조각상.glb', pos: [-3.2, 0, 12.6], rotY: Math.PI, targetHeight: 3.2, snapBottomY: 0 },
  statueRight: { file: '조각상.glb', pos: [3.2, 0, 12.6], rotY: Math.PI, targetHeight: 3.2, snapBottomY: 0 },
};