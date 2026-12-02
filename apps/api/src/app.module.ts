import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AppController } from './app.controller';
import { AuthGuard } from './auth.guard';
import { AlertService } from './alerts/alert.service';
import { AlertValidator } from './alerts/alert-validator';
import { AuthCookieService } from './auth/auth-cookie.service';
import { AuthService } from './auth/auth.service';
import { OriginGuard } from './auth/origin.guard';
import { config } from './config';
import { EventProcessingService } from './events/event-processing.service';
import { NormalizedEventValidator } from './events/normalized-event.validator';
import { DatabaseService } from './infrastructure/database/database.service';
import { NotificationDeliveryService } from './notifications/notification-delivery.service';
import { DeliveryHistoryService } from './notifications/delivery-history.service';
import { ProviderRegistry } from './notifications/provider-registry';
import { DeliveryUpdatePublisher } from './notifications/delivery-update.publisher';
import { TopicService } from './topics/topic.service';
import { AdminInspectionService } from './admin/admin-inspection.service';

@Module({
  imports: [
    JwtModule.register({
      secret: config.jwtSecret,
      signOptions: { expiresIn: '2h' }
    })
  ],
  controllers: [AppController],
  providers: [
    DatabaseService,
    AuthService,
    AuthCookieService,
    OriginGuard,
    AlertValidator,
    AlertService,
    ProviderRegistry,
    DeliveryUpdatePublisher,
    NotificationDeliveryService,
    DeliveryHistoryService,
    EventProcessingService,
    NormalizedEventValidator,
    TopicService,
    AdminInspectionService,
    AuthGuard,
    { provide: APP_GUARD, useClass: OriginGuard }
  ]
})
export class AppModule {}
