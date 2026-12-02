import { describe, expect, it, vi } from 'vitest';
import { ApiClient } from '../src/api/api-client';
import { TopicService } from '../src/services/topic.service';

describe('TopicService', () => {
  it('maps topic source configuration', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 'topic-1' }), { status: 200 }));
    const service = new TopicService(new ApiClient('http://api.test', fetcher));

    await service.create({
      name: ' Space weather ',
      slug: 'space-weather',
      description: '',
      apiUrl: ' https://example.test/events ',
      pollIntervalSeconds: '60',
      credentialType: 'bearer',
      credentialValue: 'secret',
      active: true
    });

    expect(JSON.parse(String((fetcher.mock.calls[0][1] as RequestInit).body))).toEqual({
      name: 'Space weather',
      slug: 'space-weather',
      description: undefined,
      apiUrl: 'https://example.test/events',
      pollIntervalSeconds: '60',
      credentialType: 'bearer',
      credentialValue: 'secret',
      active: true
    });

  });

  it('sends null source values so an admin can return a topic to demo mode', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 'topic-1' }), { status: 200 }));
    const service = new TopicService(new ApiClient('http://api.test', fetcher));

    await service.update('topic-1', {
      name: 'News',
      slug: 'news',
      description: '',
      apiUrl: '',
      pollIntervalSeconds: '',
      credentialType: '',
      credentialValue: '',
      active: true
    });

    const request = fetcher.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(String(request.body))).toEqual(expect.objectContaining({
      apiUrl: null,
      pollIntervalSeconds: null,
      credentialType: null
    }));
  });

  it('calls the selected topic demo endpoint', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ deliveries: 1 }), { status: 200 }));
    const service = new TopicService(new ApiClient('http://api.test', fetcher));

    await service.demo('topic-1');

    expect(fetcher.mock.calls[0][0]).toBe('http://api.test/admin/topics/topic-1/demo');
  });
});
