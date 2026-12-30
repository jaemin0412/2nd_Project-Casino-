import { io } from 'socket.io-client';

export function createRealtimeSocket() {
  const { protocol, origin, hostname } = window.location;
  // HTTPS는 같은 주소의 /socket.io 프록시를 거쳐 WSS로 연결합니다.
  const url = protocol === 'https:' ? origin : `http://${hostname}:3001`;

  return io(url, { transports: ['websocket', 'polling'] });
}
