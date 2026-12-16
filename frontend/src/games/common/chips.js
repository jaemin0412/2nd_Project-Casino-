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
  const chip = [...CHIP_DENOMS].reverse().find(({ value }) => amount >= value) || CHIP_DENOMS[0];
  return { backgroundColor: chip.color, color: chip.text, '--chip-face': chip.color, '--chip-ink': chip.text };
}