import { NormalizedEvent } from '../types';

export class NormalizedEventValidator {
  validate(value: unknown): NormalizedEvent {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('Event payload must be an object');
    }
    const body = value as Record<string, unknown>;
    const event: NormalizedEvent = {
      sourceEventId: this.requiredText(body.sourceEventId, 'Source event ID'),
      category: this.requiredText(body.category, 'Event category'),
      title: this.requiredText(body.title, 'Event title'),
      summary: this.requiredText(body.summary, 'Event summary'),
      occurredAt: this.date(body.occurredAt)
    };
    if (body.location !== undefined && body.location !== null) {
      event.location = this.requiredText(body.location, 'Event location');
    }
    if (body.severity !== undefined && body.severity !== null) {
      event.severity = this.number(body.severity, 'Event severity');
    }
    if (body.symbol !== undefined && body.symbol !== null) {
      event.symbol = this.requiredText(body.symbol, 'Event symbol');
    }
    if (body.percentageChange !== undefined && body.percentageChange !== null) {
      event.percentageChange = this.number(body.percentageChange, 'Percentage change');
    }
    return event;
  }

  private requiredText(value: unknown, label: string): string {
    if (typeof value !== 'string' || !value.trim()) throw new Error(`${label} is required`);
    return value.trim();
  }

  private number(value: unknown, label: string): number {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error(`${label} must be a finite number`);
    }
    return value;
  }

  private date(value: unknown): string {
    const date = this.requiredText(value, 'Occurred at');
    if (Number.isNaN(Date.parse(date))) throw new Error('Occurred at must be a valid date');
    return date;
  }
}
