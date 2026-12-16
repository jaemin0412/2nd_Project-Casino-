export const fireBowlPositions = [10.5, 2.5, -5.5].flatMap((z) =>
  [-3.2, 3.2].map((x) => [x, z]),
);

export const entranceFlameModels = fireBowlPositions.map(([x, z]) => ({
  file: 'fire.glb',
  pos: [x, 1.62, z],
  snapBottomY: 1.62,
  targetHeight: .72,
  noCastShadow: true,
}));
