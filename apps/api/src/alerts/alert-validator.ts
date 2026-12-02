import { Injectable } from '@nestjs/common';
import { AlertConditions, Category, ProviderType } from '../types';
import { isValidEmail, isValidSlackWebhookUrl } from '../input-validation';

export interface AlertInput {
  name: string;
  category: Category;
  conditions: AlertConditions;
  channels: { providerType: ProviderType; destination: string }[];
}

@Injectable()
export class AlertValidator {
  validate(body: Record<string, unknown>, channels: unknown): AlertInput {
    if (typeof body.name !== 'string' || !body.name.trim()) throw new Error('Alert name is required');
    if (typeof body.category !== 'string' || !body.category.trim()) throw new Error('Alert topic is required');
    if (!body.conditions || typeof body.conditions !== 'object' || Array.isArray(body.conditions) ||
        Object.keys(body.conditions).length === 0) {
      throw new Error('At least one alert condition is required');
    }
    if (!Array.isArray(channels) || channels.length === 0) {
      throw new Error('At least one notification channel is required');
    }
    const conditions = body.conditions as Record<string, unknown>;
    const supportedKeys = new Set(['keywords', 'location', 'minSeverity', 'symbol', 'minPercentageChange']);
    const unsupportedKey = Object.keys(conditions).find((key) => !supportedKeys.has(key));
    if (unsupportedKey) throw new Error(`Unsupported alert condition: ${unsupportedKey}`);

    const normalizedConditions: AlertConditions = {};
    if (conditions.keywords !== undefined) {
      if (!Array.isArray(conditions.keywords)) throw new Error('Keywords must not be empty');
      const keywords = conditions.keywords
        .filter((keyword): keyword is string => typeof keyword === 'string')
        .map((keyword) => keyword.trim())
        .filter(Boolean);
      if (keywords.length === 0 || keywords.length !== conditions.keywords.length) {
        throw new Error('Keywords must not be empty');
      }
      normalizedConditions.keywords = keywords;
    }
    for (const key of ['location', 'symbol'] as const) {
      if (conditions[key] !== undefined) {
        if (typeof conditions[key] !== 'string' || !conditions[key].trim()) {
          throw new Error(`${key} must not be empty`);
        }
        normalizedConditions[key] = conditions[key].trim();
      }
    }
    for (const key of ['minSeverity', 'minPercentageChange'] as const) {
      if (conditions[key] !== undefined) {
        const value = conditions[key];
        if (typeof value !== 'number' || !Number.isFinite(value) || (key === 'minSeverity' && value < 0)) {
          throw new Error(`${key} must be a valid number`);
        }
        normalizedConditions[key] = value;
      }
    }
    if (Object.keys(normalizedConditions).length === 0) {
      throw new Error('At least one effective alert condition is required');
    }
    const normalizedChannels = channels.map((channel) => {
      if (!channel || typeof channel !== 'object') throw new Error('Invalid notification channel');
      const candidate = channel as Record<string, unknown>;
      if (!['email', 'slack'].includes(String(candidate.providerType)) ||
          typeof candidate.destination !== 'string' || !candidate.destination.trim()) {
        throw new Error('Invalid notification channel');
      }
      const destination = candidate.destination.trim();
      if (candidate.providerType === 'email' && !isValidEmail(destination)) {
        throw new Error('Invalid email destination');
      }
      if (candidate.providerType === 'slack' && !isValidSlackWebhookUrl(destination)) {
        throw new Error('Invalid Slack webhook URL');
      }
      return {
        providerType: candidate.providerType as ProviderType,
        destination
      };
    });
    return {
      name: body.name.trim(),
      category: body.category as Category,
      conditions: normalizedConditions,
      channels: normalizedChannels
    };
  }
}
