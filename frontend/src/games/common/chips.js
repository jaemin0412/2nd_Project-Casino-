export const CHIP_DENOMS = [
  { value: 100, color: '#e2e8f0', text: '#0f172a' },
  { value: 500, color: '#7c3aed', text: '#ffffff' },
  { value: 1000, color: '#dc2626', text: '#ffffff' },
  { value: 5000, color: '#d4af37', text: '#111111' },
];

export function formatChipText(amount) {
  if (amount >= 1000) {
    const k = amount / 1000;
    return Number.isInteger(k) ? `${k}K` : `${k.toFixed(1)}K`;
  }
  return String(amount);
}

export function getPlacedChipStyle(amount) {
  if (amount >= 5000) return { backgroundColor: '#d4af37', color: '#111111' };
  if (amount >= 1000) return { backgroundColor: '#dc2626', color: '#ffffff' };
  if (amount >= 500) return { backgroundColor: '#7c3aed', color: '#ffffff' };
  return { backgroundColor: '#e2e8f0', color: '#0f172a' };
}