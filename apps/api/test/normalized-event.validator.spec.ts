import { NormalizedEventValidator } from '../src/events/normalized-event.validator';

describe('NormalizedEventValidator', () => {
  const validator = new NormalizedEventValidator();

  it('normalizes a valid event', () => {
    expect(validator.validate({
      sourceEventId: ' source-1 ',
      category: 'natural_disaster',
      title: ' Earthquake ',
      summary: ' Reported ',
      occurredAt: '2026-12-02T16:00:00.000Z',
      severity: 4
    })).toEqual(expect.objectContaining({
      sourceEventId: 'source-1',
      title: 'Earthquake',
      severity: 4
    }));
  });

  it.each([
    ['empty source ID', { sourceEventId: ' ', category: 'news', title: 'Title', summary: 'Summary', occurredAt: '2026-12-02' }],
    ['missing title', { sourceEventId: 'id', category: 'news', summary: 'Summary', occurredAt: '2026-12-02' }],
    ['invalid date', { sourceEventId: 'id', category: 'news', title: 'Title', summary: 'Summary', occurredAt: 'invalid' }],
    ['non-finite severity', { sourceEventId: 'id', category: 'news', title: 'Title', summary: 'Summary', occurredAt: '2026-12-02', severity: Number.NaN }]
  ])('rejects %s', (_case, event) => {
    expect(() => validator.validate(event)).toThrow();
  });
});
