import * as THREE from 'three';

const BUBBLE_DURATION = 5.0; // 말풍선 유지 시간 (초)
const FADE_DURATION = 0.6;   // 사라질 때 페이드아웃 시간 (초)

function wrapText(ctx, text, maxWidth, maxLines = 2) {
  const lines = [];
  let current = '';

  for (const ch of Array.from(text)) {
    const next = current + ch;
    if (ctx.measureText(next).width > maxWidth && current.length > 0) {
      lines.push(current);
      if (lines.length === maxLines) {
        let last = lines[maxLines - 1];
        while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) {
          last = last.slice(0, -1);
        }
        lines[maxLines - 1] = last + '…';
        return lines;
      }
      current = ch;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

export function createChatBubble(message, { duration = BUBBLE_DURATION } = {}) {
  const text = String(message ?? '').trim();
  if (!text) return null;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  const fontSize = 26;
  const lineHeight = 34;
  const padX = 24;
  const padY = 16;
  const maxTextWidth = 430;

  ctx.font = `700 ${fontSize}px "Malgun Gothic", "Noto Sans KR", sans-serif`;
  const lines = wrapText(ctx, text, maxTextWidth, 2);

  const longestLine = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const boxW = Math.min(480, Math.max(110, longestLine + padX * 2));
  const boxH = lines.length * lineHeight + padY * 2;
  const tailH = 14;
  const tailW = 16;

  const boxX = (canvas.width - boxW) / 2;
  const boxY = canvas.height - tailH - boxH - 6;
  const centerX = canvas.width / 2;

  // 말풍선 본체
  ctx.fillStyle = 'rgba(14, 14, 22, 0.88)';
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.9)';
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 16);
  ctx.fill();
  ctx.stroke();

  // 아래쪽 꼬리
  ctx.beginPath();
  ctx.moveTo(centerX - tailW / 2, boxY + boxH - 1);
  ctx.lineTo(centerX + tailW / 2, boxY + boxH - 1);
  ctx.lineTo(centerX, boxY + boxH + tailH);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(centerX - tailW / 2, boxY + boxH);
  ctx.lineTo(centerX, boxY + boxH + tailH);
  ctx.lineTo(centerX + tailW / 2, boxY + boxH);
  ctx.stroke();

  // 텍스트
  ctx.fillStyle = '#f8f5ec';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const startY = boxY + padY + lineHeight / 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line, centerX, startY + idx * lineHeight);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  });

  const sprite = new THREE.Sprite(material);
  sprite.center.set(0.5, 0); // 하단 꼬리 기준 정렬 (1줄·2줄 상관없이 닉네임과 안 겹침)
  sprite.scale.set(2.1, 0.66, 1);
  sprite.renderOrder = 10;

  let elapsed = 0;

  return {
    sprite,
    update(dt) {
      elapsed += dt;
      if (elapsed >= duration) return false;
      const remain = duration - elapsed;
      if (remain < FADE_DURATION) {
        material.opacity = Math.max(0, remain / FADE_DURATION);
      }
      return true;
    },
    dispose() {
      sprite.parent?.remove(sprite);
      texture.dispose();
      material.dispose();
    },
  };
}