export function formatSlotDetail(parsed) {
return `릴: [ ${parsed.reels.join(' | ')} ] (${parsed.outcomeLabel || ''})`;
}