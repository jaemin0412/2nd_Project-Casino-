const cabinet = { file: '슬롯 머신.glb', targetHeight: 2.4, snapBottomY: 0 };

export const slotMachineModels = {
  machine1: { ...cabinet, pos: [-6.0, 0, -2.6], rotY: Math.PI / 2 },
  machine2: { ...cabinet, pos: [-6.0, 0, 1.6], rotY: Math.PI / 2 },
  machine3: { ...cabinet, pos: [6.0, 0, -2.6], rotY: -Math.PI / 2 },
  machine4: { ...cabinet, pos: [6.0, 0, 1.6], rotY: -Math.PI / 2 },
};
