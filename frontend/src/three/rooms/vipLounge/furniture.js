// Existing vipLounge furniture model settings. Coordinates and values are unchanged.
export const vipLoungeFurnitureModels = {
  item1: {
      file: '라운지소파.glb',
      pos: [0.6, 0, -1.2],
      rotY: -Math.PI / 2, // 좌측 공연장을 바라보는 방향 (반대면 Math.PI / 2로 조정)
      targetHeight: 0.95,
      snapBottomY: 0,
      noCastShadow: true,
    },
  item2: {
      file: '공연장.glb',
      pos: [-8.6, 0, -1.2],
      rotY: Math.PI / 2, // 중앙 소파를 바라보는 방향
      targetHeight: 3.6,
      snapBottomY: 0,
      noCastShadow: true,
    },
  item3: {
      file: '와인바캐비넷.glb',
      pos: [0, 0, -10.4],
      rotY: 0,
      targetHeight: 2.6,
      snapBottomY: 0,
      noCastShadow: true,
    },
  item4: { file: '자판기.glb', pos: [10.6, 0, 3.6], rotY: -Math.PI / 2, targetHeight: 1.95, snapBottomY: 0, noCastShadow: true },
  item5: { file: '쓰레기통.glb', pos: [10.4, 0, 5.4], rotY: -Math.PI / 2, targetHeight: 0.82, snapBottomY: 0 },
  item6: { file: '1인용 소파.glb', pos: [-6.0, 0, -8.8], rotY: 0.4, targetHeight: 0.92, snapBottomY: 0 },
  item7: { file: '1인용 소파.glb', pos: [6.0, 0, -8.8], rotY: -0.4, targetHeight: 0.92, snapBottomY: 0 },
  item8: { file: '동그란 흔들의자.glb', pos: [-8.4, 0, 5.2], rotY: 0.8, targetHeight: 1.9, snapBottomY: 0 },
};
