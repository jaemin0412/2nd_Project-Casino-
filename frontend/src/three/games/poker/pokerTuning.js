// Poker-only controls. Smaller movement / hold values are easier and more sensitive.
export const POKER_INPUT = {
  minMove: 0.02,  //작은이동에 반응하는 코드
  maxMove: 0.032,  //낮추면 메뉴이동쉬워짐 이동에 반응하는 코드
  palmMoveRatio: 0.14,
  smoothing: 0.65, // 0..1: higher follows the finger faster.
  fingerExtension: 1.045,
  poseStableMs: 65,  
  fistHoldMs: 140,    //주먹쥐는거로 메뉴선택이 빨라짐
  moveCooldownMs: 260,  //높이면 연속이동을 방지함
  selectCooldownMs: 250,  //선택 후 잠금시간
  rearmQuietMs: 120,
  quietMotion: 0.006,
  trackingGraceMs: 700,
  minConfidence: 0.3,
};

export const POKER_PEEK = {
  pinchGap: 0.42, // Thumb/index gap divided by palm width: larger is easier to grip.
  pinchHoldMs: 100,
  openRange: 0.75, // Smaller = less thumb/index spreading needed to reveal a card.
  vHoldMs: 280,
};

export const POKER_VIEW = {
  minPixelRatio: 1.5,
  maxPixelRatio: 2,
  headGain: 2.1,
  headLostMs: 1400,
  canvasWidth: 1280,
  canvasHeight: 960,
  canvasScale: 2,
  monitorWidth: 2.25,
  monitorHeight: 0.95,
  monitorCenterY: -0.48,
  privateCardY: 625,
  privateCardScale: 0.64,
};
