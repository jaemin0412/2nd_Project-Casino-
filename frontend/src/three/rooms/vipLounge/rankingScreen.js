import * as THREE from 'three';

let rankingCanvas = null;
let rankingCtx = null;
let rankingTexture = null;

// 기본 표시용 더미 데이터 (백엔드 API 연동 전 미리보기용)
const DEFAULT_RANKINGS = [
  { rank: 1, nickname: 'AUREUM_KING', tier: 'ROYAL', chips: 2450000, winRate: 68.4 },
  { rank: 2, nickname: 'VIP_JAE', tier: 'DIAMOND', chips: 1820000, winRate: 64.1 },
  { rank: 3, nickname: 'GOLDEN_ACE', tier: 'DIAMOND', chips: 1390000, winRate: 59.8 },
  { rank: 4, nickname: 'LUNA_HIGH', tier: 'PLATINUM', chips: 985000, winRate: 55.2 },
  { rank: 5, nickname: 'MIDNIGHT_7', tier: 'GOLD', chips: 740000, winRate: 51.9 },
];

/**
 * 캔버스에 VIP 랭킹 TOP 5를 그리는 함수
 * @param {Array} list - [{ nickname, tier, chips, winRate }]
 */
export function updateVipRankingBoard(list = DEFAULT_RANKINGS) {
  if (!rankingCtx || !rankingCanvas || !rankingTexture) return;

  const ctx = rankingCtx;
  const w = rankingCanvas.width;
  const h = rankingCanvas.height;

  // 1. 다크 배경 그라데이션
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#14101a');
  bg.addColorStop(1, '#0a080e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 2. 내부 골드 테두리
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // 3. 상단 헤더 영역
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 34px "Pretendard", "Malgun Gothic", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('AUREUM VIP LIVE RANKING', 48, 76);

  // LIVE 배지
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(w - 135, 64, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fca5a5';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('LIVE TOP 5', w - 48, 72);

  // 헤더 구분선
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 98);
  ctx.lineTo(w - 48, 98);
  ctx.stroke();

  // 컬럼 타이틀
  ctx.fillStyle = '#9ca3af';
  ctx.font = 'bold 19px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('RANK', 56, 134);
  ctx.fillText('PLAYER', 165, 134);
  ctx.fillText('TIER', 475, 134);
  ctx.textAlign = 'right';
  ctx.fillText('WIN RATE', 735, 134);
  ctx.fillText('CHIPS', w - 56, 134);

  // 4. 랭킹 리스트 (최대 5명)
  const top5 = (list && list.length ? list : DEFAULT_RANKINGS).slice(0, 5);
  const startY = 160;
  const rowH = 62;

  top5.forEach((item, idx) => {
    const y = startY + idx * rowH;
    const rankNum = item.rank ?? idx + 1;

    // 행 배경 (1위는 골드 하이라이트)
    ctx.fillStyle = idx === 0 ? 'rgba(253, 224, 71, 0.14)' : 'rgba(255, 255, 255, 0.04)';
    ctx.fillRect(44, y - 6, w - 88, rowH - 10);

    // 순위 색상
    const rankColor = idx === 0 ? '#fde047' : idx === 1 ? '#e5e7eb' : idx === 2 ? '#f59e0b' : '#9ca3af';
    ctx.fillStyle = rankColor;
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`#${rankNum}`, 60, y + 30);

    // 닉네임
    ctx.fillStyle = '#ffffff';
    ctx.font = idx === 0 ? 'bold 25px sans-serif' : '24px sans-serif';
    ctx.fillText(String(item.nickname || 'GUEST').slice(0, 14), 165, y + 30);

    // 티어
    ctx.fillStyle = '#f5d78e';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(String(item.tier || 'VIP'), 475, y + 29);

    // 승률
    const winRateText = item.winRate !== undefined ? `${Number(item.winRate).toFixed(1)}%` : '-';
    ctx.fillStyle = '#86efac';
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(winRateText, 735, y + 30);

    // 보유 칩
    const chipsText = `${Number(item.chips || 0).toLocaleString()} C`;
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(chipsText, w - 56, y + 30);
  });

  // 5. 하단 갱신 시각 표시
  const nowStr = new Date().toLocaleTimeString('ko-KR', { hour12: false });
  ctx.fillStyle = '#6b7280';
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`UPDATED ${nowStr}`, w - 48, h - 28);

  rankingTexture.needsUpdate = true;
}

/**
 * VIP 라운지 우측 벽면에 대형 랭킹 스크린 설치
 */
export function buildVipRankingScreen(group) {
  const screenGroup = new THREE.Group();
  screenGroup.name = 'vip-ranking-screen';

  // 캔버스 & 텍스처 초기화
  rankingCanvas = document.createElement('canvas');
  rankingCanvas.width = 1024;
  rankingCanvas.height = 512;
  rankingCtx = rankingCanvas.getContext('2d');

  rankingTexture = new THREE.CanvasTexture(rankingCanvas);
  rankingTexture.colorSpace = THREE.SRGBColorSpace;
  rankingTexture.minFilter = THREE.LinearFilter;

  // 초기 화면 렌더링
  updateVipRankingBoard(DEFAULT_RANKINGS);

  const screenW = 5.4;
  const screenH = 2.7;

  // 골드 외곽 프레임
  const frameMesh = new THREE.Mesh(
    new THREE.BoxGeometry(screenW + 0.24, screenH + 0.24, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.75, roughness: 0.28 })
  );
  screenGroup.add(frameMesh);

  // 실제 디스플레이 패널 (자체 발광 효과로 어두운 실내에서도 선명하게 유지)
  const displayMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(screenW, screenH),
    new THREE.MeshBasicMaterial({ map: rankingTexture })
  );
  displayMesh.position.z = 0.08;
  screenGroup.add(displayMesh);

  // 우측 벽면(x: 15.85), 와인바와 당구대 사이 빈 벽에 배치 (실내 -X 방향 바라보기)
  screenGroup.position.set(15.85, 4.1, -7.2);
  screenGroup.rotation.y = -Math.PI / 2;

  group.add(screenGroup);
}