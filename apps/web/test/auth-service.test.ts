import { describe, expect, it, vi } from 'vitest';
import { ApiClient } from '../src/api/api-client';
import { AuthService } from '../src/services/auth.service';

describe('AuthService', () => {
  it('restores the current user through the cookie-backed /me request', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ id: 'user-1', email: 'user@example.com', role: 'user' }),
      { status: 200 }
    ));
    const service = new AuthService(new ApiClient('http://api.test', fetcher));

    await expect(service.currentUser()).resolves.toEqual({
      id: 'user-1',
      email: 'user@example.com',
      role: 'user'
    });
    expect((fetcher.mock.calls[0][1] as RequestInit).credentials).toBe('include');
  });

  it('uses the explicit logout endpoint', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ status: 'signed_out' }),
      { status: 200 }
    ));
    const service = new AuthService(new ApiClient('http://api.test', fetcher));

    await expect(service.logout()).resolves.toEqual({ status: 'signed_out' });
    expect(fetcher.mock.calls[0][0]).toBe('http://api.test/auth/logout');
    expect((fetcher.mock.calls[0][1] as RequestInit).method).toBe('POST');
  });
});
