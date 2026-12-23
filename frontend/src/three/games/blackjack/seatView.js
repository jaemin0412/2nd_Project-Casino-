import * as T from 'three';
import { CARD_WIDTH } from '../../common/cards/playingCard.js';

export const FOCUS = new T.Vector3(0, 1.08, -0.6);
export const TABLE_RADIUS = Object.freeze({ x: 3.8, z: 3.78 });
export const TABLE_CENTER_Z = -0.25;
export const PLAYER_CARD_DISTANCE = 1.06;

// In-game seats use a wider arc independently of the room entrance.
export function seatView(number = 3) {
  const index = Math.max(0, Math.min(5, number - 1));
  const angle = 0.12 + ((Math.PI - 0.24) * index) / 5;
  const position = new T.Vector3(4.12 * Math.cos(angle), 1.62, 3.88 * Math.sin(angle) + 0.28);
  const forward = FOCUS.clone().sub(position).setY(0).normalize();
  const right = new T.Vector3(-forward.z, 0, forward.x);
  const yaw = Math.atan2(-forward.x, -forward.z);
  return {
    number, position, forward, right, yaw,
    point: (side, distance, y) =>
      position.clone().addScaledVector(forward, distance).addScaledVector(right, side).setY(y),
  };
}

export function cardRow(count, width) {
  const step = CARD_WIDTH + 0.065;
  const scale = Math.min(1, width / (CARD_WIDTH + Math.max(0, count - 1) * step));
  return { scale, spacing: step * scale };
}

export function playerCardLayout(frame, handCount, handIndex, cardCount, cardIndex) {
  const areaWidth = 1.5;
  const gap = 0.13;
  const handWidth = (areaWidth - (handCount - 1) * gap) / handCount;
  const center = (handIndex - (handCount - 1) / 2) * (handWidth + gap);
  const { scale, spacing } = cardRow(cardCount, handWidth);
  const side = center + (cardIndex - (cardCount - 1) / 2) * spacing;
  return { scale, position: frame.point(side, PLAYER_CARD_DISTANCE, 1.008) };
}
