export function formatTabletNumber(value) {
  if (typeof value === 'bigint') return value.toLocaleString('ko-KR');
  if (typeof value === 'string' && /^-?\d+$/.test(value)) return BigInt(value).toLocaleString('ko-KR');
  if (Number.isSafeInteger(value)) return value.toLocaleString('ko-KR');
  return '—';
}
