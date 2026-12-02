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

    await service.create(draft);

    const request = fetcher.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(String(request.body))).toEqual({
      name: 'Storm alert',
      category: 'natural_disaster',
      conditions: { keywords: ['storm'] },
      channels: [{ providerType: 'email', destination: 'user@example.com' }]
    });
  });

  it('loads the dashboard through the session, alerts, and deliveries endpoints', async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'user-1', email: 'user@example.com', role: 'user' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([{ id: 'alert-1' }]), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([{ id: 'delivery-1' }]), { status: 200 }));
    const service = new AlertService(new ApiClient('http://api.test', fetcher));

    await expect(service.loadDashboard()).resolves.toEqual({
      user: { id: 'user-1', email: 'user@example.com', role: 'user' },
      alerts: [{ id: 'alert-1' }],
      deliveries: [{ id: 'delivery-1' }]
    });
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
      'http://api.test/me',
      'http://api.test/alerts',
      'http://api.test/deliveries'
    ]);
  });

  it('does not request user alerts for an administrator dashboard', async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'admin-1', email: 'admin@example.com', role: 'admin' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([{ id: 'delivery-1' }]), { status: 200 }));
    const service = new AlertService(new ApiClient('http://api.test', fetcher));

    await expect(service.loadDashboard()).resolves.toEqual({
      user: { id: 'admin-1', email: 'admin@example.com', role: 'admin' },
      alerts: [],
      deliveries: [{ id: 'delivery-1' }]
    });
    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
      'http://api.test/me',
      'http://api.test/deliveries'
    ]);
  });

  it('deletes an alert through the authenticated API', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    const service = new AlertService(new ApiClient('http://api.test', fetcher));

    await service.delete('alert-1');

    expect(fetcher).toHaveBeenCalledWith(
      'http://api.test/alerts/alert-1',
      expect.objectContaining({ method: 'DELETE' })
    );
  });

  it('updates alerts with structured conditions and multiple channels', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 'alert-1' }), { status: 200 }));
    const service = new AlertService(new ApiClient('http://api.test', fetcher));

    await service.update('alert-1', {
      name: 'Market alert',
      category: 'market_movements',
      keyword: 'shares',
      providerType: 'email',
      destination: 'ignored@example.com',
      conditions: { symbol: 'ACME', minPercentageChange: 5 },
      channels: [
        { providerType: 'email', destination: 'first@example.com' },
        { providerType: 'slack', destination: 'https://hooks.slack.com/services/test' }
      ]
    });

    expect(fetcher).toHaveBeenCalledWith(
      'http://api.test/alerts/alert-1',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          name: 'Market alert',
          category: 'market_movements',
          conditions: { symbol: 'ACME', minPercentageChange: 5 },
          channels: [
            { providerType: 'email', destination: 'first@example.com' },
            { providerType: 'slack', destination: 'https://hooks.slack.com/services/test' }
          ]
        })
      })
    );
  });

  it('clears only the current viewer delivery history', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: 'cleared', hidden: 2 }), { status: 200 }));
    const service = new AlertService(new ApiClient('http://api.test', fetcher));

    await expect(service.clearDeliveryHistory()).resolves.toEqual({ status: 'cleared', hidden: 2 });
    expect(fetcher).toHaveBeenCalledWith(
      'http://api.test/deliveries/history',
      expect.objectContaining({ method: 'DELETE' })
    );
  });
});
