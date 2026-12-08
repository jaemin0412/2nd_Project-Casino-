import { lobbyRoom } from './lobbyRoom';
import { blackjackRoom } from './blackjackRoom';
import { pokerRoom } from './pockerRoom'; // 파일명을 pokerRoom.js로 변경하면 여기도 './pokerRoom'으로 수정
import { baccaratRoom } from './baccaratRoom';
import { rouletteRoom } from './rouletteRoom';
import { slotRoom } from './slotRoom';
import { vipLoungeRoom } from './vipLoungeRoom';

export const DEFAULT_ROOM_ID = 'lobby-room';

export const ROOMS = {
  'lobby-room': lobbyRoom,
  'blackjack-room': blackjackRoom,
  'poker-room': pokerRoom,
  'baccarat-room': baccaratRoom,
  'roulette-room': rouletteRoom,
  'slot-room': slotRoom,
  'vip-lounge-room': vipLoungeRoom,
};