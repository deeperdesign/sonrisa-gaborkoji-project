import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { unlinkSync } from 'node:fs';

process.env.DATABASE_PATH = `/tmp/world-alerts-http-integration-${process.pid}.sqlite`;
process.env.PROVIDER_MODE = 'local';
process.env.JWT_SECRET = 'integration-test-secret';

const { AppModule } = require('../src/app.module') as typeof import('../src/app.module');
const { NotificationDeliveryService } = require('../src/notifications/notification-delivery.service') as typeof import('../src/notifications/notification-delivery.service');
const { ApiExceptionFilter } = require('../src/http/api-exception.filter') as typeof import('../src/http/api-exception.filter');

describe('HTTP integration', () => {
  let app: INestApplication;
  let databasePath: string;

  beforeAll(async () => {
    databasePath = process.env.DATABASE_PATH as string;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(NotificationDeliveryService)
      .useValue({
        createDeliveries: jest.fn(),
        enqueuePending: jest.fn().mockResolvedValue(true),
        recoverPending: jest.fn().mockResolvedValue(undefined)
      })
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    try {
      unlinkSync(databasePath);
    } catch {
      // The database may already be cleaned up by the test environment.
    }
  });

  async function login(email: string, password: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password })
      .expect(201);
    return response.headers['set-cookie'][0].split(';')[0];
  }

  it('runs authentication and owned alert lifecycle through HTTP', async () => {
    const cookie = await login('user@example.com', 'user-password');

    await request(app.getHttpServer())
      .get('/me')
      .set('Cookie', cookie)
      .expect(200)
      .expect(({ body }) => expect(body).toEqual({
        id: 'demo-user',
        email: 'user@example.com',
        role: 'user'
      }));

    const created = await request(app.getHttpServer())
      .post('/alerts')
      .set('Cookie', cookie)
      .send({
        name: 'Integration alert',
        category: 'breaking_news',
        conditions: { keywords: ['integration'], location: 'global' },
        channels: [{ providerType: 'email', destination: 'integration@example.com' }]
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/alerts/${created.body.id}`)
      .set('Cookie', cookie)
      .send({ enabled: false })
      .expect(200)
      .expect(({ body }) => expect(body.enabled).toBe(false));

    await request(app.getHttpServer())
      .delete(`/alerts/${created.body.id}`)
      .set('Cookie', cookie)
      .expect(200)
      .expect(({ body }) => expect(body.status).toBe('deleted'));
  });

  it('enforces role boundaries and redacts admin alert destinations', async () => {
    const userCookie = await login('user@example.com', 'user-password');
    const created = await request(app.getHttpServer())
      .post('/alerts')
      .set('Cookie', userCookie)
      .send({
        name: 'Redaction alert',
        category: 'breaking_news',
        conditions: { keywords: ['redaction'], location: 'global' },
        channels: [{ providerType: 'email', destination: 'private@example.com' }]
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/admin/events')
      .set('Cookie', userCookie)
      .send({
        sourceEventId: 'integration-user-event',
        category: 'breaking_news',
        title: 'Denied',
        summary: 'Users cannot ingest admin events.',
        occurredAt: '2026-12-02T18:00:00.000Z'
      })
      .expect(403);

    const adminCookie = await login('admin@example.com', 'admin-password');
    await request(app.getHttpServer())
      .get('/admin/alerts')
      .set('Cookie', adminCookie)
      .expect(200)
      .expect(({ body }) => {
        const alert = body.find((candidate: { id: string }) => candidate.id === created.body.id);
        expect(alert.channels[0].destination).toBe('[redacted]');
      });
  });

  it('returns structured errors for malformed authenticated requests', async () => {
    const cookie = await login('user@example.com', 'user-password');
    await request(app.getHttpServer())
      .post('/alerts')
      .set('Cookie', cookie)
      .send({ channels: [] })
      .expect(400)
      .expect(({ body }) => {
        expect(body).toEqual(expect.objectContaining({
          statusCode: 400,
          code: 'VALIDATION_ERROR',
          message: expect.any(String),
          path: '/alerts'
        }));
      });
  });
});
