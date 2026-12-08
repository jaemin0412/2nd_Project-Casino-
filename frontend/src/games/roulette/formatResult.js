export function formatRouletteDetail(parsed) {
return `당첨 번호: ${parsed.winningNumber} (${parsed.color}, ${parsed.parity})`;
}