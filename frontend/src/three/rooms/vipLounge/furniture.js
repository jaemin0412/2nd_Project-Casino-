export const vipLoungeFurnitureModels = {
  // 1. 중앙 듀얼 라운지 소파 존 & 샴페인 버킷
  item1: {
    file: '라운지소파.glb',
    pos: [-2.4, 0, -1.5],
    rotY: -Math.PI / 2,
    targetHeight: 1.08,
    snapBottomY: 0,
    noCastShadow: true,
  },
  loungeSofaEast: {
    file: '라운지소파.glb',
    pos: [2.8, 0, -1.5],
    rotY: Math.PI / 2,
    targetHeight: 1.08,
    snapBottomY: 0,
    noCastShadow: true,
  },
  item12: { file: '샴페인버킷.glb', pos: [-3.45, 0, -1.5], rotY: 0, targetHeight: 0.45, snapBottomY: 0.46 },
  champagneBucket2: { file: '샴페인버킷.glb', pos: [3.85, 0, -1.5], rotY: 0.8, targetHeight: 0.45, snapBottomY: 0.46 },

  // 2. 좌측 확장 공연장 존 & 주변 여백 채우기
  item2: {
    file: '공연장.glb',
    pos: [-17.8, 0, -1.5],
    rotY: Math.PI / 2,
    targetHeight: 5.0,
    snapBottomY: -0.60,
    noCastShadow: true,
  },
  item9: {
    file: '공연장마이크.glb',
    pos: [-16.55, 0, -1.35],
    rotY: -Math.PI / 2,
    targetHeight: 1.95,
    snapBottomY: 0.96,
  },
  stageNeon: { file: '네온장식.glb', pos: [-21.3, 4.6, -1.5], rotY: Math.PI / 2, targetHeight: 2.6 },
  stageChampagneCart: { file: '샴페인카트.glb', pos: [-13.4, 0, -10.8], rotY: -0.3, targetHeight: 1.0, snapBottomY: 0 },

  // 3. 뒷벽 대형 와인바 존
  item3: { file: '와인바캐비넷.glb', pos: [0, 0, -14.9], rotY: 0, targetHeight: 3.6, snapBottomY: 0, noCastShadow: true },
  wineFridge1: { file: '와인냉장고.glb', pos: [-3.8, 0, -14.85], rotY: 0, targetHeight: 2.8, snapBottomY: 0, noCastShadow: true },
  wineFridge2: { file: '와인냉장고.glb', pos: [-5.6, 0, -14.85], rotY: 0, targetHeight: 2.8, snapBottomY: 0, noCastShadow: true },
  wineFridge3: { file: '와인냉장고.glb', pos: [3.8, 0, -14.85], rotY: 0, targetHeight: 2.8, snapBottomY: 0, noCastShadow: true },
  wineFridge4: { file: '와인냉장고.glb', pos: [5.6, 0, -14.85], rotY: 0, targetHeight: 2.8, snapBottomY: 0, noCastShadow: true },
  barStool1: { file: '바스툴.glb', pos: [-2.4, 0, -13.1], rotY: Math.PI, targetHeight: 0.88, snapBottomY: 0 },
  barStool2: { file: '바스툴.glb', pos: [-0.8, 0, -13.1], rotY: Math.PI, targetHeight: 0.88, snapBottomY: 0 },
  barStool3: { file: '바스툴.glb', pos: [0.8, 0, -13.1], rotY: Math.PI, targetHeight: 0.88, snapBottomY: 0 },
  barStool4: { file: '바스툴.glb', pos: [2.4, 0, -13.1], rotY: Math.PI, targetHeight: 0.88, snapBottomY: 0 },
  item13: { file: '위스키잔세트.glb', pos: [-1.0, 0, -12.2], rotY: 0, targetHeight: 0.28, snapBottomY: 1.11 },
  item14: { file: '와인잔성.glb', pos: [1.5, 0, -12.2], rotY: 0, targetHeight: 0.68, snapBottomY: 1.11 },
  cocktailCherry: { file: '체리칵테일.glb', pos: [-2.2, 0, -12.2], rotY: 0.3, targetHeight: 0.30, snapBottomY: 1.11 },
  cocktailPeach: { file: '피치칵테일.glb', pos: [2.5, 0, -12.2], rotY: -0.4, targetHeight: 0.30, snapBottomY: 1.11 },
  item15: { file: '샴페인카트.glb', pos: [-7.6, 0, -12.4], rotY: 0.4, targetHeight: 1.0, snapBottomY: 0 },

  // 4. 남서쪽 벽난로 & 흔들의자 존 (벽난로 x: -21.2, 흔들의자 x: -17.8, 테이블 x: -16.1)
  fireplace1: { file: '벽난로.glb', pos: [-21.2, 0, 5.5], rotY: Math.PI / 2, targetHeight: 2.5, snapBottomY: 0, noCastShadow: true },
  fireplace2: { file: '벽난로.glb', pos: [-21.2, 0, 8.5], rotY: Math.PI / 2, targetHeight: 2.5, snapBottomY: 0, noCastShadow: true },
  fireplace3: { file: '벽난로.glb', pos: [-21.2, 0, 11.5], rotY: Math.PI / 2, targetHeight: 2.5, snapBottomY: 0, noCastShadow: true },
  swing1: { file: '동그란 흔들의자.glb', pos: [-17.8, 0, 5.5], rotY: Math.PI, targetHeight: 1.95, snapBottomY: 0 },
  swing2: { file: '동그란 흔들의자.glb', pos: [-17.8, 0, 8.0], rotY: Math.PI, targetHeight: 1.95, snapBottomY: 0 },
  swing3: { file: '동그란 흔들의자.glb', pos: [-17.8, 0, 10.5], rotY: Math.PI, targetHeight: 1.95, snapBottomY: 0 },
  swing4: { file: '동그란 흔들의자.glb', pos: [-17.8, 0, 13.0], rotY: Math.PI, targetHeight: 1.95, snapBottomY: 0 },
  fireplaceTable1: { file: 'table.glb', pos: [-16.1, 0, 5.5], rotY: Math.PI / 2, targetHeight: 0.72, snapBottomY: 0 },
  fireplaceTable2: { file: 'table.glb', pos: [-16.1, 0, 8.0], rotY: Math.PI / 2, targetHeight: 0.72, snapBottomY: 0 },
  fireplaceTable3: { file: 'table.glb', pos: [-16.1, 0, 10.5], rotY: Math.PI / 2, targetHeight: 0.72, snapBottomY: 0 },
  fireplaceTable4: { file: 'table.glb', pos: [-16.1, 0, 13.0], rotY: Math.PI / 2, targetHeight: 0.72, snapBottomY: 0 },

  // 5. 홀 좌·우 1인 가죽 소파 & 사이드 여백 소파 추가
  sofaSingle1: { file: '1인용 소파.glb', pos: [-7.2, 0, -4.5], rotY: Math.PI / 2, targetHeight: 1.0, snapBottomY: 0 },
  sofaSingle2: { file: '1인용 소파.glb', pos: [-7.2, 0, -1.5], rotY: Math.PI / 2, targetHeight: 1.0, snapBottomY: 0 },
  sofaSingle3: { file: '1인용 소파.glb', pos: [-7.2, 0, 1.5], rotY: Math.PI / 2, targetHeight: 1.0, snapBottomY: 0 },
  sofaSingle4: { file: '1인용 소파.glb', pos: [7.4, 0, -4.5], rotY: -Math.PI / 2, targetHeight: 1.0, snapBottomY: 0 },
  sofaSingle5: { file: '1인용 소파.glb', pos: [7.4, 0, -1.5], rotY: -Math.PI / 2, targetHeight: 1.0, snapBottomY: 0 },
  sofaSingle6: { file: '1인용 소파.glb', pos: [7.4, 0, 1.5], rotY: -Math.PI / 2, targetHeight: 1.0, snapBottomY: 0 },
  rightWallSofa1: { file: '1인용 소파.glb', pos: [19.8, 0, -12.5], rotY: -Math.PI / 2, targetHeight: 1.0, snapBottomY: 0 },
  rightWallSofa2: { file: '1인용 소파.glb', pos: [19.8, 0, -6.5], rotY: -Math.PI / 2, targetHeight: 1.0, snapBottomY: 0 },
  // furniture.js — 좌측 공연장 존 주변 소품 정리
  stageChampagneCart: { file: '샴페인카트.glb', pos: [-11.2, 0, -13.2], rotY: -0.3, targetHeight: 1.0, snapBottomY: 0 },

  // 6. 리프레시먼트 & 우측 전방 전시용차
  item4: { file: '자판기.glb', pos: [9.2, 0, -17.2], rotY: 0, targetHeight: 2.1, snapBottomY: 0, noCastShadow: true },
  item5: { file: '쓰레기통.glb', pos: [10.8, 0, -17.2], rotY: 0, targetHeight: 0.9, snapBottomY: 0 },
  item17: { file: '전시용차.glb', pos: [14.5, 0, 10.5], rotY: -Math.PI / 4, targetHeight: 1.5, snapBottomY: 0.16 },

  // 7. 출구 포탈 양옆 대형 조각상 & 로비화분 (코너/벽면 여백 보강)
  plant3: { file: '로비화분.glb', pos: [-12.5, 0, -16.8], rotY: 0, targetHeight: 1.6, snapBottomY: 0, noCastShadow: true },
  plant4: { file: '로비화분.glb', pos: [16.8, 0, -16.8], rotY: 0, targetHeight: 1.6, snapBottomY: 0, noCastShadow: true },
  plant5: { file: '로비화분.glb', pos: [-20.4, 0, -16.2], rotY: 0, targetHeight: 1.6, snapBottomY: 0, noCastShadow: true },
  plant6: { file: '로비화분.glb', pos: [-20.4, 0, 16.2], rotY: 0, targetHeight: 1.6, snapBottomY: 0, noCastShadow: true },
  plant7: { file: '로비화분.glb', pos: [20.4, 0, -16.2], rotY: 0, targetHeight: 1.6, snapBottomY: 0, noCastShadow: true },
  plant8: { file: '로비화분.glb', pos: [20.4, 0, 16.2], rotY: 0, targetHeight: 1.6, snapBottomY: 0, noCastShadow: true },
  plant10: { file: '로비화분.glb', pos: [20.4, 0, -3.5], rotY: 0, targetHeight: 1.5, snapBottomY: 0, noCastShadow: true },

  christmasTree1: { file: 'christmastree.glb', pos: [-14.7, 0, 5.5], rotY: 0, targetHeight: 2.65, snapBottomY: 0 },
  christmasTree2: { file: 'christmastree.glb', pos: [-14.7, 0, 8.0], rotY: 0.4, targetHeight: 2.65, snapBottomY: 0 },
  christmasTree3: { file: 'christmastree.glb', pos: [-14.7, 0, 10.5], rotY: 0.8, targetHeight: 2.65, snapBottomY: 0 },
  christmasTree4: { file: 'christmastree.glb', pos: [-14.7, 0, 13.0], rotY: 1.2, targetHeight: 2.65, snapBottomY: 0 },

  // 8. 트리 앞 향수 진열대(3개), 문 앞 쥬얼리 디스플레이(2개), 수영장 문 앞 가죽 디스플레이(2개)
  // furniture.js — 대형 진열대(향수 3개, 쥬얼리 2개, 레더 2개) 설정 예시
  perfumeDisplay1: {
    file: 'perfumestand.glb',pos: [0, 0, 8.5],rotY: 0,targetHeight: 3.0,snapBottomY: 0 },

  // 중앙 진입 통로(x: 0) 비우고 z: 8.5 라인 좌·우 대칭 진열대 배치
  leatherDisplay1: {
    file: 'leatherdisplay.glb',
    pos: [-3.4, 0, 8.5],
    rotY: Math.PI / 6,
    targetHeight: 3.0,
    snapBottomY: 0,
  },
  perfumeDisplay1: {
    file: 'perfumestand.glb',
    pos: [3.4, 0, 8.5],
    rotY: -Math.PI / 6,
    targetHeight: 3.0,
    snapBottomY: 0,
  },

  jewelryDisplay1: {
    file: 'jewelrydisplay.glb',
    pos: [-4.6, 0, 16.4],
    rotY: Math.PI,
    targetHeight: 3.2,
    snapBottomY: 0,
  },
  jewelryDisplay2: {
    file: 'jewelrydisplay.glb',
    pos: [4.6, 0, 16.4],
    rotY: Math.PI,
    targetHeight: 3.2,
    snapBottomY: 0,
  },
};