import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { HealthResponseDto } from './http/response.dto';
import { NotificationDeliveryService } from './notifications/notification-delivery.service';

@ApiTags('Health')
@Controller()
export class HealthController {
  constructor(private readonly delivery: NotificationDeliveryService) {}

  @Get('/health')
  @ApiOperation({ summary: 'Check API health' })
  @ApiResponse({ status: 200, type: HealthResponseDto })
  health() {
    return { status: 'ok', providerMode: process.env.PROVIDER_MODE ?? 'local' };
  }

  @Get('/ready')
  @ApiOperation({ summary: 'Check API dependency readiness' })
  @ApiResponse({ status: 200, type: HealthResponseDto })
  async ready() {
    if (!(await this.delivery.isReady())) {
      throw new ServiceUnavailableException('API dependencies are not ready');
    }
    return { status: 'ok', providerMode: process.env.PROVIDER_MODE ?? 'local' };
  }
}
