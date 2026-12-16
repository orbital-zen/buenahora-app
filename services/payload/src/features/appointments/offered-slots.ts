/** Keep the scheduling grid precise while offering starts a full service apart. */
export function availabilityStep(durationMinutes: number): number {
  return Number.isSafeInteger(durationMinutes) && durationMinutes >= 30 ? durationMinutes : 30;
}

export function availabilityPrecision(intervalMinutes: number, durationMinutes: number): number {
  let a = Math.max(1, Math.trunc(intervalMinutes)), b = availabilityStep(durationMinutes);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Select only real available starts, without mutating the source or creating times. */
export function offeredSlots<T extends { start: string }>(slots: T[], durationMinutes: number): T[] {
  const separation = availabilityStep(durationMinutes) * 60000;
  const ordered = slots.map(slot => ({ slot, start: Date.parse(slot.start) }))
    .filter(item => Number.isFinite(item.start)).sort((a, b) => a.start - b.start);
  const result: T[] = [];
  let next = -Infinity;
  for (const item of ordered) {
    if (item.start < next) continue;
    result.push(item.slot);
    next = item.start + separation;
  }
  return result;
}
