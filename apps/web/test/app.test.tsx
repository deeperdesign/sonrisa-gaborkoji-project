import { render, screen, waitFor } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

class FakeEventSource {
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  addEventListener(): void {}
  removeEventListener(): void {}
  close(): void {}
}

const topic = {
  id: 'topic-1',
  slug: 'breaking_news',
  name: 'Breaking news',
  active: true,
  hasApiUrl: false,
  createdAt: '2026-12-02T00:00:00.000Z',
  updatedAt: '2026-12-02T00:00:00.000Z'
};

let activeRole: 'user' | 'admin' = 'user';
let AppComponent: typeof import('../src/App').App;

function installFetch() {
  const fetcher = vi.fn((input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith('/me')) {
      return Promise.resolve(new Response(JSON.stringify({
        id: `${activeRole}-1`,
        email: `${activeRole}@example.com`,
        role: activeRole
      }), { status: 200 }));
    }
    if (url.endsWith('/alerts')) {
      return Promise.resolve(new Response('[]', { status: 200 }));
    }
    if (url.endsWith('/deliveries')) {
      return Promise.resolve(new Response('[]', { status: 200 }));
    }
    if (url.endsWith('/admin/topics')) {
      return Promise.resolve(new Response(JSON.stringify([topic]), { status: 200 }));
    }
    if (url.endsWith('/admin/alerts') || url.endsWith('/admin/users') ||
        url.endsWith('/admin/events') || url.endsWith('/admin/matches')) {
      return Promise.resolve(new Response('[]', { status: 200 }));
    }
    if (url.endsWith('/topics')) {
      return Promise.resolve(new Response(JSON.stringify([topic]), { status: 200 }));
    }
    return Promise.resolve(new Response('{}', { status: 200 }));
  });
  vi.stubGlobal('fetch', fetcher);
  vi.stubGlobal('EventSource', FakeEventSource);
}

describe('App', () => {
  beforeAll(async () => {
    installFetch();
    ({ App: AppComponent } = await import('../src/App'));
  });
  afterAll(() => vi.unstubAllGlobals());

  it('loads the user dashboard and exposes alert creation', async () => {
    activeRole = 'user';
    render(<AppComponent />);

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Create alert' })).toBeTruthy());
    expect(screen.queryByText('Manage topics')).toBeNull();
  });

  it('loads the admin dashboard without personal alert controls', async () => {
    activeRole = 'admin';
    render(<AppComponent />);

    await waitFor(() => expect(screen.getByText('Manage topics')).toBeTruthy());
    expect(screen.queryByText('Create alert')).toBeNull();
    expect(screen.queryByText('Your alerts')).toBeNull();
  });
});
