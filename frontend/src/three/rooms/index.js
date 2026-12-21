import { entranceRoom } from './entranceRoom';
import { lobbyRoom } from './lobbyRoom';
import { vipLoungeRoom } from './vipLoungeRoom';
import { baccaratRoom } from './baccaratRoom';
import { blackjackRoom } from './blackjackRoom';
import { pokerRoom } from './pockerRoom';
import { rouletteRoom } from './rouletteRoom';
import { slotRoom } from './slotRoom';
import { vipPoolRoom } from './vipPool/room.js';
import { holdemRoom } from './holdem/room.js';

import { secretRooms } from './secret/secretRooms.js';

export const DEFAULT_ROOM_ID = 'entrance-room';

export const ROOMS = {
  [entranceRoom.id]: entranceRoom,
  [lobbyRoom.id]: lobbyRoom,
  [vipLoungeRoom.id]: vipLoungeRoom,
  [baccaratRoom.id]: baccaratRoom,
  [blackjackRoom.id]: blackjackRoom,
  [pokerRoom.id]: pokerRoom,
  [rouletteRoom.id]: rouletteRoom,
  [slotRoom.id]: slotRoom,
  [vipPoolRoom.id]: vipPoolRoom,
  [holdemRoom.id]: holdemRoom,
  ...Object.fromEntries(secretRooms.map(room => [room.id, room])),
};