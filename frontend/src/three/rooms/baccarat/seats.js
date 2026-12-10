import {baccaratLoungeSeats} from './lounge.js';
import { baccaratSeatLayout } from './layout.js';

export const baccaratSeats = [
  ...baccaratLoungeSeats,
  ...baccaratSeatLayout.map((seat, i) => ({
    id: seat.id, type: 'seat', name: '바카라 좌석 ' + (i + 1),
    pos: seat.pos, sitPos: [seat.pos[0], 1.45, seat.pos[2]],
    lookAt: seat.lookAt, radius: 0.65,
  })),
  { id: 'baccarat-bench', type: 'seat', name: '바카라 대기 벤치',
    pos: [5.8, 0, -1], sitPos: [5.6, 1.15, -1], lookAt: [0, 1.4, -1], radius: 2.4 },
];
