const supported = new Set(['IRONMAN', 'HULK', 'SASUKE']);

// A complete optional snapshot; legacy clients continue sending only position.
function readAvatarSnapshot(payload, previous) {
  const raw = payload.avatarState;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return previous;
  const code = supported.has(raw.code) ? raw.code : null;
  const transformed = (code === 'IRONMAN' || code === 'HULK') && raw.transformed === true;
  return {
    code,
    transformed,
    flying: code === 'IRONMAN' && transformed && raw.flying === true,
    isMoving: raw.isMoving === true,
    isRunning: raw.isRunning === true,
    isJumping: raw.isJumping === true,
    isSwimming: raw.isSwimming === true,
    isSeated: raw.isSeated === true,
    seatPose: raw.seatPose === 'lay' ? 'lay' : 'sit',
    isClimbingStairs: raw.isClimbingStairs === true,
  };
}

module.exports = { readAvatarSnapshot };
