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

  it('submits the deterministic demo event contract', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    const service = new AlertService(new ApiClient('http://api.test', fetcher));

    await service.submitDemoEvent();

    const request = fetcher.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(String(request.body));
    expect(fetcher.mock.calls[0][0]).toBe('http://api.test/admin/events');
    expect(body).toEqual(expect.objectContaining({
      category: 'natural_disaster',
      title: 'Earthquake detected',
      location: 'Iceland',
      severity: 4
    }));
    expect(body.sourceEventId).toMatch(/^demo-\d+$/);
  });
});
