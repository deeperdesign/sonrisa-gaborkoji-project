import { describe, expect, it, vi } from 'vitest';
import { ApiClient } from '../src/api/api-client';
import { AlertService } from '../src/services/alert.service';
import { AlertDraft } from '../src/types';

describe('AlertService', () => {
  it('maps a form draft to the backend alert contract', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 'alert-1' }), { status: 200 }));
    const service = new AlertService(new ApiClient('http://api.test', fetcher));
    const draft: AlertDraft = {
      name: '  Storm alert ',
      category: 'natural_disaster',
      keyword: ' storm ',
      providerType: 'email',
      destination: ' user@example.com '
    };

    await service.create('token-1', draft);

    const request = fetcher.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(String(request.body))).toEqual({
      name: 'Storm alert',
      category: 'natural_disaster',
      conditions: { keywords: ['storm'] },
      channels: [{ providerType: 'email', destination: 'user@example.com' }]
    });
  });
});
