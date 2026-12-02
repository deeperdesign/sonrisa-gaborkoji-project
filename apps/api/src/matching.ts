import { AlertConditions, NormalizedEvent } from './types';

export function evaluateMatch(
  event: NormalizedEvent,
  conditions: AlertConditions
): { matched: boolean; reason: string } {
  const checks: string[] = [];
  if (conditions.keywords?.length) {
    const haystack = `${event.title} ${event.summary}`.toLowerCase();
    const passed = conditions.keywords.every((keyword) =>
      haystack.includes(keyword.toLowerCase())
    );
    checks.push(`keywords=${passed}`);
    if (!passed) return { matched: false, reason: checks.join('; ') };
  }
  if (conditions.location) {
    const passed = event.location?.toLowerCase() === conditions.location.toLowerCase();
    checks.push(`location=${passed}`);
    if (!passed) return { matched: false, reason: checks.join('; ') };
  }
  if (conditions.minSeverity !== undefined) {
    const passed = (event.severity ?? -1) >= conditions.minSeverity;
    checks.push(`severity=${passed}`);
    if (!passed) return { matched: false, reason: checks.join('; ') };
  }
  if (conditions.symbol) {
    const passed = event.symbol?.toLowerCase() === conditions.symbol.toLowerCase();
    checks.push(`symbol=${passed}`);
    if (!passed) return { matched: false, reason: checks.join('; ') };
  }
  if (conditions.minPercentageChange !== undefined) {
    const passed = (event.percentageChange ?? -Infinity) >= conditions.minPercentageChange;
    checks.push(`percentageChange=${passed}`);
    if (!passed) return { matched: false, reason: checks.join('; ') };
  }
  return { matched: true, reason: checks.length ? checks.join('; ') : 'category matched' };
}
