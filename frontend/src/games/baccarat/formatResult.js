export function formatBaccaratDetail(parsed) {
return `PLAYER ${parsed.playerScore} vs BANKER ${parsed.bankerScore} → 승자: ${parsed.winner}`;
}