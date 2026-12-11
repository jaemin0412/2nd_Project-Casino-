import * as T from 'three';
import { blackjackChairLayout } from '../../rooms/blackjack/layout.js';
export const FOCUS = new T.Vector3(0, 1.08, -0.6);
export function seatView(number = 3) {
  const seat = blackjackChairLayout[Math.max(0, Math.min(5, number - 1))],
    position = new T.Vector3(seat.pos[0], 1.62, seat.pos[2] + 0.13),
    forward = FOCUS.clone().sub(position).setY(0).normalize(),
    right = new T.Vector3(-forward.z, 0, forward.x),
    yaw = Math.atan2(-forward.x, -forward.z);
  return {
    number,
    position,
    forward,
    right,
    yaw,
    point: (side, distance, y) =>
      position.clone().addScaledVector(forward, distance).addScaledVector(right, side).setY(y),
  };
}
