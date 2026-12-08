// Lobby: 기존 seats 값과 배열 순서를 그대로 보존합니다.
export const lobbySeats = [
    {
      id: 'lobby-bench-left',
      type: 'seat',
      name: '로비 좌측 대기 벤치',
      pos: [-5.2, 0, 5.8],
      sitPos: [-5.1, 1.15, 5.6],
      lookAt: [0, 1.6, -4.0],
      radius: 2.5,
    },
    {
      id: 'lobby-bench-right',
      type: 'seat',
      name: '로비 우측 대기 벤치',
      pos: [4.6, 0, 5.8],
      sitPos: [4.5, 1.15, 5.6],
      lookAt: [0, 1.6, -4.0],
      radius: 2.5,
    },
    {
      id: 'lobby-sofa-1',
      type: 'seat',
      name: '로비 휴식 소파',
      pos: [-10.8, 0, 4.2],
      sitPos: [-10.6, 1.15, 4.2],
      lookAt: [0, 1.5, 0],
      radius: 2.4,
    },
  ];
