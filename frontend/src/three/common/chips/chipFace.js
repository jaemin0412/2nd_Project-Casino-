export function drawChipFace(ctx, chip, radius, amount = chip.value, focused = false, depth = 0) {
  ctx.save();
  if (depth) {
    ctx.fillStyle = '#161520';
    ctx.beginPath();
    ctx.ellipse(0, depth * 1.35, radius * 1.15, depth * .42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = chip.color;
    ctx.shadowColor = '#0009';
    ctx.shadowBlur = depth;
    ctx.beginPath();
    ctx.arc(0, depth * .44, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  const glaze = ctx.createRadialGradient(-radius * .35, -radius * .38, 0, 0, 0, radius);
  glaze.addColorStop(0, '#fff9');
  glaze.addColorStop(.42, '#fff3');
  glaze.addColorStop(.78, '#fff0');
  glaze.addColorStop(1, '#0006');
  ctx.shadowColor = focused ? '#ffdd91' : 'transparent';
  ctx.shadowBlur = focused ? radius * .42 : 0;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = chip.color;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = glaze;
  ctx.fill();
  ctx.strokeStyle = focused ? '#fff2bf' : '#f3e4c3';
  ctx.lineWidth = radius * .13;
  ctx.setLineDash([radius * .19, radius * .22]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * .89, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = radius * .036;
  ctx.beginPath();
  ctx.arc(0, 0, radius * .63, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 ' + (radius * (amount > 9999 ? .36 : .43)) + 'px Arial';
  ctx.fillStyle = chip.text;
  ctx.fillText('$' + Number(amount).toLocaleString(), 0, 1, radius * 1.37);
  ctx.restore();
}
