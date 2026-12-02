import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  Res,
  Sse,
  UseGuards
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Response } from 'express';
import { AlertService } from './alerts/alert.service';
import { AuthCookieService } from './auth/auth-cookie.service';
import { AuthService } from './auth/auth.service';
import { AuthGuard, AuthenticatedRequest } from './auth.guard';
import { EventProcessingService } from './events/event-processing.service';
import { NotificationDeliveryService } from './notifications/notification-delivery.service';
import { DeliveryUpdatePublisher } from './notifications/delivery-update.publisher';
import { NormalizedEvent } from './types';

@Controller()
export class AppController {
  constructor(
    private readonly auth: AuthService,
    private readonly authCookies: AuthCookieService,
    private readonly alertsService: AlertService,
    private readonly events: EventProcessingService,
    private readonly deliveryService: NotificationDeliveryService,
    private readonly deliveryUpdates: DeliveryUpdatePublisher,
    private readonly jwt: JwtService
  ) {}

  @Get('/health')
  health() {
    return { status: 'ok', providerMode: process.env.PROVIDER_MODE ?? 'local' };
  }

  @Post('/auth/login')
  login(@Body() body: { email?: string; password?: string }, @Res({ passthrough: true }) response: Response) {
    const user = body.email && body.password ? this.auth.authenticate(body.email, body.password) : undefined;
    if (!user) {
      throw new HttpException('Invalid credentials', HttpStatus.UNAUTHORIZED);
    }
    this.authCookies.setToken(response, this.jwt.sign({ sub: user.id, role: user.role }));
    return { user };
  }

  @Post('/auth/logout')
  logout(@Res({ passthrough: true }) response: Response) {
    this.authCookies.clearToken(response);
    return { status: 'signed_out' };
  }

  @UseGuards(AuthGuard)
  @Get('/me')
  me(@Req() req: AuthenticatedRequest) {
    return req.user;
  }

  @UseGuards(AuthGuard)
  @Get('/alerts')
  alerts(@Req() req: AuthenticatedRequest) {
    return this.alertsService.list(req.user);
  }

  @UseGuards(AuthGuard)
  @Post('/alerts')
  createAlert(@Req() req: AuthenticatedRequest, @Body() body: Record<string, unknown>) {
    try {
      return this.alertsService.create(req.user, body);
    } catch (error) {
      throw new HttpException(error instanceof Error ? error.message : 'Invalid alert', HttpStatus.BAD_REQUEST);
    }
  }

  @UseGuards(AuthGuard)
  @Get('/alerts/:id')
  alert(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    const alert = this.alertsService.get(id, req.user);
    if (!alert) throw new HttpException('Alert not found', HttpStatus.NOT_FOUND);
    return alert;
  }

  @UseGuards(AuthGuard)
  @Patch('/alerts/:id')
  updateAlert(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() body: Record<string, unknown>) {
    try {
      const alert = this.alertsService.update(id, req.user, body);
      if (!alert) throw new HttpException('Alert not found', HttpStatus.NOT_FOUND);
      return alert;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(error instanceof Error ? error.message : 'Invalid alert', HttpStatus.BAD_REQUEST);
    }
  }

  @UseGuards(AuthGuard)
  @Delete('/alerts/:id')
  deleteAlert(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    if (!this.alertsService.delete(id, req.user)) throw new HttpException('Alert not found', HttpStatus.NOT_FOUND);
    return { status: 'deleted' };
  }

  @UseGuards(AuthGuard)
  @Get('/deliveries')
  deliveries(@Req() req: AuthenticatedRequest) {
    return this.deliveryService.list(req.user);
  }

  @UseGuards(AuthGuard)
  @Sse('/events/deliveries')
  deliveryEvents(@Req() req: AuthenticatedRequest) {
    return this.deliveryUpdates.subscribe(req.user);
  }

  @UseGuards(AuthGuard)
  @Post('/admin/events')
  async ingestEvent(@Req() req: AuthenticatedRequest, @Body() event: NormalizedEvent) {
    try {
      return await this.events.ingest(req.user, event);
    } catch (error) {
      const status = error instanceof Error && error.message.includes('Administrator') ? HttpStatus.FORBIDDEN : HttpStatus.BAD_REQUEST;
      throw new HttpException(error instanceof Error ? error.message : 'Invalid event', status);
    }
  }

  @UseGuards(AuthGuard)
  @Get('/admin/alerts')
  adminAlerts(@Req() req: AuthenticatedRequest) {
    if (req.user.role !== 'admin') throw new HttpException('Administrator access required', HttpStatus.FORBIDDEN);
    return this.alertsService.list(req.user);
  }

  @UseGuards(AuthGuard)
  @Get('/admin/deliveries')
  adminDeliveries(@Req() req: AuthenticatedRequest) {
    if (req.user.role !== 'admin') throw new HttpException('Administrator access required', HttpStatus.FORBIDDEN);
    return this.deliveryService.list(req.user);
  }
}
