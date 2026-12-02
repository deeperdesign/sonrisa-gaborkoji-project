import { evaluateMatch } from '../src/matching';

describe('evaluateMatch', () => {
  const event = {
    sourceEventId: 'event-1',
    category: 'breaking_news' as const,
    title: 'Major earthquake reported',
    summary: 'A major earthquake affected the region.',
    location: 'Iceland',
    severity: 4,
    occurredAt: new Date().toISOString()
  };

  it('matches all AND criteria', () => {
    expect(
      evaluateMatch(event, {
        keywords: ['earthquake'],
        location: 'Iceland',
        minSeverity: 3
      }).matched
    ).toBe(true);
  });

  it('rejects when one criterion fails', () => {
    expect(evaluateMatch(event, { keywords: ['flood'] }).matched).toBe(false);
  });

  it('matches keywords case-insensitively', () => {
    expect(evaluateMatch(event, { keywords: ['EARTHQUAKE'] }).matched).toBe(true);
  });

  it('rejects missing event values for threshold criteria', () => {
    expect(evaluateMatch(event, { minPercentageChange: 1 }).reason).toBe('percentageChange=false');
  });

  it('evaluates every configured criterion with AND semantics', () => {
    expect(evaluateMatch({
      ...event,
      symbol: 'ACME',
      percentageChange: 8
    }, {
      keywords: ['earthquake'],
      location: 'iceland',
      minSeverity: 4,
      symbol: 'acme',
      minPercentageChange: 5
    })).toEqual({
      matched: true,
      reason: 'keywords=true; location=true; severity=true; symbol=true; percentageChange=true'
    });
  });
});
