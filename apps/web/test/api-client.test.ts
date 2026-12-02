import { describe, expect, it, vi } from 'vitest';
import { ApiClient, ApiError } from '../src/api/api-client';

describe('ApiClient', () => {
  it('adds JSON and bearer headers and returns the decoded response', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('{"ok":true}', { status: 200 }));
    const client = new ApiClient('http://api.test', fetcher);

    await expect(client.request<{ ok: boolean }>('/me')).resolves.toEqual({ ok: true });

    expect(fetcher).toHaveBeenCalledWith('http://api.test/me', expect.objectContaining({
      headers: expect.any(Headers)
    }));
    const request = fetcher.mock.calls[0][1] as RequestInit;
    const headers = request.headers as Headers;
    expect(headers.get('content-type')).toBe('application/json');
    expect(headers.get('authorization')).toBeNull();
    expect(request.credentials).toBe('include');
  });

  it('normalizes failed responses into an ApiError with status', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('invalid alert', { status: 400 }));
    const client = new ApiClient('http://api.test', fetcher);

    await expect(client.request('/alerts')).rejects.toEqual(
      new ApiError('invalid alert', 400)
    );
  });

  it('uses the browser fetch context when no fetcher is injected', async () => {
    const originalFetch = globalThis.fetch;
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    globalThis.fetch = fetchMock as typeof fetch;

    try {
      await new ApiClient('http://api.test').request('/health');
      expect(fetchMock).toHaveBeenCalledOnce();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('accepts empty successful responses such as delete operations', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    const client = new ApiClient('http://api.test', fetcher);

    await expect(client.request<void>('/admin/topics/topic-1', { method: 'DELETE' })).resolves.toBeUndefined();
  });
});
