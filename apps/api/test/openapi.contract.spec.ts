import { Test } from '@nestjs/testing';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AuthController } from '../src/auth/auth.controller';
import { AlertsController } from '../src/alerts/alerts.controller';
import { AdminController } from '../src/admin/admin.controller';
import { DeliveryController } from '../src/delivery.controller';
import { HealthController } from '../src/health.controller';
import { TopicsController } from '../src/topics/topics.controller';
import { AuthService } from '../src/auth/auth.service';
import { AuthCookieService } from '../src/auth/auth-cookie.service';
import { AlertService } from '../src/alerts/alert.service';
import { AdminInspectionService } from '../src/admin/admin-inspection.service';
import { DeliveryHistoryService } from '../src/notifications/delivery-history.service';
import { DeliveryUpdatePublisher } from '../src/notifications/delivery-update.publisher';
import { EventProcessingService } from '../src/events/event-processing.service';
import { TopicService } from '../src/topics/topic.service';
import { JwtService } from '@nestjs/jwt';
import { NotificationDeliveryService } from '../src/notifications/notification-delivery.service';

describe('OpenAPI contract', () => {
  it('documents the implemented route groups and request schemas', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [
        HealthController,
        AuthController,
        AlertsController,
        TopicsController,
        DeliveryController,
        AdminController
      ],
      providers: [
        { provide: AuthService, useValue: {} },
        { provide: AuthCookieService, useValue: {} },
        { provide: AlertService, useValue: {} },
        { provide: AdminInspectionService, useValue: {} },
        { provide: DeliveryHistoryService, useValue: {} },
        { provide: DeliveryUpdatePublisher, useValue: {} },
        { provide: EventProcessingService, useValue: {} },
        { provide: TopicService, useValue: {} },
        { provide: JwtService, useValue: {} },
        { provide: NotificationDeliveryService, useValue: { isReady: jest.fn() } }
      ]
    }).compile();
    const app = moduleRef.createNestApplication();
    const document = SwaggerModule.createDocument(app, new DocumentBuilder()
      .setTitle('World Alerts API')
      .setVersion('0.1')
      .addCookieAuth('world_alerts_session')
      .addBearerAuth()
      .build());

    expect(document.paths['/health']).toBeDefined();
    expect(document.paths['/auth/login']).toBeDefined();
    expect(document.paths['/alerts']).toBeDefined();
    expect(document.paths['/admin/topics']).toBeDefined();
    expect(document.paths['/events/deliveries']).toBeDefined();
    expect(document.components?.schemas?.AlertCreateRequestDto).toBeDefined();
    expect(document.components?.schemas?.NormalizedEventDto).toBeDefined();

    await app.close();
  });
});
