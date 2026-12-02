import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AppController } from './app.controller';
import { AuthGuard } from './auth.guard';
import { AlertService } from './alerts/alert.service';
import { AlertValidator } from './alerts/alert-validator';
import { AuthService } from './auth/auth.service';
import { config } from './config';
import { EventProcessingService } from './events/event-processing.service';
import { DatabaseService } from './infrastructure/database/database.service';
import { NotificationDeliveryService } from './notifications/notification-delivery.service';
import { ProviderRegistry } from './notifications/provider-registry';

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
    AlertValidator,
    AlertService,
    ProviderRegistry,
    NotificationDeliveryService,
    EventProcessingService,
    AuthGuard
  ]
})
export class AppModule {}
