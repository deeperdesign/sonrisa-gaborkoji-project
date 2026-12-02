import { Injectable } from '@nestjs/common';
import { AlertConditions, Category, ProviderType } from '../types';

export interface AlertInput {
  name: string;
  category: Category;
  conditions: AlertConditions;
  channels: { providerType: ProviderType; destination: string }[];
}

@Injectable()
export class AlertValidator {
  validate(body: Record<string, unknown>, channels: unknown): AlertInput {
    const categories: Category[] = ['breaking_news', 'market_movement', 'natural_disaster'];
    if (typeof body.name !== 'string' || !body.name.trim()) throw new Error('Alert name is required');
    if (!categories.includes(body.category as Category)) throw new Error('Unsupported alert category');
    if (!body.conditions || typeof body.conditions !== 'object' || Array.isArray(body.conditions) ||
        Object.keys(body.conditions).length === 0) {
      throw new Error('At least one alert condition is required');
    }
    if (!Array.isArray(channels) || channels.length === 0) {
      throw new Error('At least one notification channel is required');
    }
    const normalizedChannels = channels.map((channel) => {
      if (!channel || typeof channel !== 'object') throw new Error('Invalid notification channel');
      const candidate = channel as Record<string, unknown>;
      if (!['email', 'slack'].includes(String(candidate.providerType)) ||
          typeof candidate.destination !== 'string' || !candidate.destination.trim()) {
        throw new Error('Invalid notification channel');
      }
      return {
        providerType: candidate.providerType as ProviderType,
        destination: candidate.destination.trim()
      };
    });
    return {
      name: body.name.trim(),
      category: body.category as Category,
      conditions: body.conditions as AlertConditions,
      channels: normalizedChannels
    };
  }
}
