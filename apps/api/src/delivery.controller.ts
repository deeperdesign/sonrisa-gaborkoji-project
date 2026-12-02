import { Controller, Delete, Get, Req, Sse, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard, AuthenticatedRequest } from './auth.guard';
import { DeliveryHistoryService } from './notifications/delivery-history.service';
import { DeliveryUpdatePublisher } from './notifications/delivery-update.publisher';

@ApiTags('Deliveries')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller()
export class DeliveryController {
  constructor(
    private readonly history: DeliveryHistoryService,
    private readonly updates: DeliveryUpdatePublisher
  ) {}

  @Get('/deliveries')
  @ApiOperation({ summary: 'List delivery history visible to the authenticated user' })
  deliveries(@Req() req: AuthenticatedRequest) {
    return this.history.list(req.user);
  }

  @Delete('/deliveries/history')
  @ApiOperation({ summary: 'Hide the current viewer delivery history' })
  clearDeliveryHistory(@Req() req: AuthenticatedRequest) {
    return { status: 'cleared', hidden: this.history.clearHistory(req.user) };
  }

  @Sse('/events/deliveries')
  @ApiOperation({ summary: 'Subscribe to authenticated delivery updates' })
  deliveryEvents(@Req() req: AuthenticatedRequest) {
    return this.updates.subscribe(req.user);
  }
}
