export function wagerLimits(balance, minimum = 20, maximum = 500) {
  const finite = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const gems = Math.max(0, Math.floor(finite(balance, 0)));
  const min = Math.max(1, Math.ceil(finite(minimum, 20)));
  const max = Math.min(gems, Math.max(0, Math.floor(finite(maximum, 500))));
  return { gems, min, max, canBet: max >= min };
}
export function clampWager(value, limits) {
  if (!limits.canBet) return 0;
  const requested = Number.isFinite(Number(value)) ? Number(value) : limits.min;
  const steps = Math.floor((Math.max(limits.min, Math.min(limits.max, requested)) - limits.min) / 10);
  return limits.min + steps * 10;
}
