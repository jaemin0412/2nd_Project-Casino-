const transformable = new Set(['IRONMAN', 'HULK']);

export function createAvatarSnapshot(avatar, motion = {}) {
  const code = avatar?.code ?? null;
  const transformed = code === 'IRONMAN' ? !!avatar.skin?.armored
    : code === 'HULK' ? !!avatar.skin?.transformed : false;
  return {
    code,
    transformed,
    flying: code === 'IRONMAN' && transformed && !!avatar?.isFlying(),
    isMoving: !!motion.isMoving,
    isRunning: !!motion.isRunning,
    isJumping: !!motion.isJumping,
    isSwimming: !!motion.isSwimming,
    isSeated: !!motion.isSeated,
    seatPose: motion.seatPose === 'lay' ? 'lay' : 'sit',
    isClimbingStairs: !!motion.isClimbingStairs,
  };
}

export function isTransformable(code) {
  return transformable.has(code);
}
