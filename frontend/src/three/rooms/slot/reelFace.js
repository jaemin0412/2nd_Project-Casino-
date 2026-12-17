function gradient(ctx, x, y, endX, endY, colors) {
  const paint = ctx.createLinearGradient(x, y, endX, endY);
  for (const [position, color] of colors) paint.addColorStop(position, color);
  return paint;
}

const gold = [[0, '#fff5ba'], [.28, '#ffd66a'], [.59, '#c17d1d'], [1, '#fff0a2']];
const silver = [[0, '#ffffff'], [.3, '#bde1ff'], [.65, '#638ab8'], [1, '#e4f1ff']];
const ruby = [[0, '#ff999d'], [.29, '#f43955'], [.67, '#a20938'], [1, '#630523']];

function polygon(ctx, points, paint, stroke) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = paint;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function metalText(ctx, text, size, colors, outline) {
  ctx.font = `900 ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = outline;
  ctx.fillStyle = gradient(ctx, 0, -size / 2, 0, size / 2, colors);
  ctx.strokeText(text, 0, 1, 156);
  ctx.fillText(text, 0, 1, 156);
}

function fruit(ctx, x, y, rx, ry, colors, tilt = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(rx, ry);
  const sheen = ctx.createRadialGradient(-.32, -.47, .03, 0, 0, 1);
  for (const [position, color] of colors) sheen.addColorStop(position, color);
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.ellipse(0, 0, 1, 1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSymbol(ctx, symbol) {
  const brass = gradient(ctx, -40, -55, 42, 57, gold);
  if (symbol === 'SEVEN') {
    metalText(ctx, '7', 145, ruby, '#f6be57');
  } else if (symbol === 'BAR') {
    ctx.beginPath();
    ctx.roundRect(-80, -37, 160, 74, 12);
    ctx.fillStyle = gradient(ctx, 0, -38, 0, 38, [[0, '#414960'], [.52, '#141b2b'], [1, '#080c18']]);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = brass;
    ctx.stroke();
    metalText(ctx, 'BAR', 53, gold, '#291803');
  } else if (symbol === 'DIAMOND') {
    polygon(ctx, [[-64, -21], [-36, -52], [36, -52], [64, -21], [0, 61]],
      gradient(ctx, -58, -51, 48, 57, silver), '#d9f5ff');
    polygon(ctx, [[-64, -21], [-25, -16], [0, 61]], '#5a94d6');
    polygon(ctx, [[-25, -16], [0, -51], [25, -16], [0, 61]], '#d9f8ff');
    polygon(ctx, [[25, -16], [64, -21], [0, 61]], '#4275b6');
    polygon(ctx, [[-36, -52], [0, -51], [-25, -16], [-64, -21]], '#aee9ff');
    polygon(ctx, [[0, -51], [36, -52], [64, -21], [25, -16]], '#84bbf2');
  } else if (symbol === 'BELL') {
    ctx.fillStyle = '#b07120';
    ctx.beginPath();
    ctx.ellipse(0, 49, 13, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-49, 37);
    ctx.quadraticCurveTo(-31, 25, -32, -5);
    ctx.bezierCurveTo(-33, -62, 33, -62, 32, -5);
    ctx.quadraticCurveTo(31, 25, 49, 37);
    ctx.quadraticCurveTo(0, 47, -49, 37);
    ctx.fillStyle = brass;
    ctx.fill();
    ctx.strokeStyle = '#ffe795';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 39, 48, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#805018';
    ctx.fill();
    ctx.stroke();
  } else if (symbol === 'CHERRY') {
    ctx.strokeStyle = '#56832c';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-28, 22);
    ctx.quadraticCurveTo(-10, -30, 27, -50);
    ctx.quadraticCurveTo(9, -24, 31, 18);
    ctx.stroke();
    fruit(ctx, 5, -42, 27, 10, [[0, '#dcf88b'], [.54, '#78a73a'], [1, '#345824']], -.32);
    fruit(ctx, -33, 27, 28, 28, ruby);
    fruit(ctx, 30, 32, 31, 28, ruby);
  } else if (symbol === 'LEMON') {
    fruit(ctx, -17, -37, 27, 11, [[0, '#dcf88b'], [.58, '#83aa3a'], [1, '#325b25']], -.45);
    fruit(ctx, 2, 10, 46, 34,
      [[0, '#fffdd4'], [.35, '#ffe75f'], [.73, '#edb528'], [1, '#a77012']], -.36);
  } else if (symbol === 'COIN' || typeof symbol === 'number') {
    for (const [radius, paint] of [[59, brass], [48, '#8c551b'], [42, brass]]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = paint;
      ctx.fill();
    }
    metalText(ctx, typeof symbol === 'number' ? `${symbol}×` : '✦', 53, gold, '#643b14');
  } else {
    metalText(ctx, '·', 68, silver, '#171f30');
  }
}

export function makeReelFace(symbol, { accent, highlighted, dark, symbolScale }) {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / 256, canvas.height / 320);

  const coin = symbol === 'COIN' || typeof symbol === 'number';
  const stops = dark
    ? [[0, '#091123'], [.23, '#203455'], [.5, '#304766'], [.78, '#17243e'], [1, '#060c18']]
    : [[0, '#74675b'], [.18, '#d6c5a7'], [.44, '#fff8e7'], [.62, '#f8ead2'], [.83, '#b4a185'], [1, '#65564b']];
  ctx.fillStyle = '#080d17';
  ctx.fillRect(0, 0, 256, 320);
  ctx.beginPath();
  ctx.roundRect(3, 4, 250, 312, dark ? 15 : 8);
  ctx.fillStyle = gradient(ctx, 0, 0, 0, 320, stops);
  ctx.fill();
  ctx.lineWidth = highlighted || coin ? 7 : 3;
  ctx.strokeStyle = coin ? '#ffda6f' : highlighted ? accent : dark ? '#7d94af' : '#c5b391';
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(14, 15, 228, 290, 6);
  ctx.strokeStyle = dark ? '#ffffff25' : '#fff5e691';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.save();
  ctx.translate(128, 160);
  ctx.scale(1, symbolScale);
  ctx.shadowColor = dark ? '#020613b8' : '#4934218c';
  ctx.shadowBlur = 11;
  ctx.shadowOffsetY = 7;
  drawSymbol(ctx, symbol);
  ctx.restore();

  const reflection = gradient(ctx, 12, 0, 180, 295,
    [[0, '#ffffff00'], [.18, '#ffffff21'], [.37, '#ffffff08'], [.55, '#ffffff00']]);
  ctx.fillStyle = reflection;
  ctx.fillRect(14, 15, 228, 290);
  return canvas;
}
