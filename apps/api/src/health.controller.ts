import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { HealthResponseDto } from './http/response.dto';

@ApiTags('Health')
@Controller()
export class HealthController {
  @Get('/health')
  @ApiOperation({ summary: 'Check API health' })
  @ApiResponse({ status: 200, type: HealthResponseDto })
  health() {
    return { status: 'ok', providerMode: process.env.PROVIDER_MODE ?? 'local' };
  }
}
