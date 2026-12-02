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
  HttpCode,
  UseGuards
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Response } from 'express';
import { AlertAuthorizationError, AlertService } from './alerts/alert.service';
import { AuthCookieService } from './auth/auth-cookie.service';
import { AuthService } from './auth/auth.service';
import { AuthGuard, AuthenticatedRequest } from './auth.guard';
import { EventProcessingService } from './events/event-processing.service';
import { NotificationDeliveryService } from './notifications/notification-delivery.service';
import { DeliveryHistoryService } from './notifications/delivery-history.service';
import { DeliveryUpdatePublisher } from './notifications/delivery-update.publisher';
import { NormalizedEvent } from './types';
import { TopicInUseError, TopicService } from './topics/topic.service';
import { isValidEmail } from './input-validation';
import { AdminInspectionAuthorizationError, AdminInspectionService } from './admin/admin-inspection.service';

function objectBody(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpException('Request body must be an object', HttpStatus.BAD_REQUEST);
  }
  return value as Record<string, unknown>;
}

@Controller()
export class AppController {
  constructor(
    private readonly auth: AuthService,
    private readonly authCookies: AuthCookieService,
    private readonly alertsService: AlertService,
    private readonly events: EventProcessingService,
    private readonly deliveryHistory: DeliveryHistoryService,
    private readonly deliveryService: NotificationDeliveryService,
    private readonly deliveryUpdates: DeliveryUpdatePublisher,
    private readonly topics: TopicService,
    private readonly adminInspection: AdminInspectionService,
    private readonly jwt: JwtService
  ) {}

  @Get('/health')
  health() {
    return { status: 'ok', providerMode: process.env.PROVIDER_MODE ?? 'local' };
  }

  @Post('/auth/login')
  login(@Body() rawBody: unknown, @Res({ passthrough: true }) response: Response) {
    const body = objectBody(rawBody) as { email?: string; password?: string };
    if (typeof body.email !== 'string' || !isValidEmail(body.email.trim()) ||
        typeof body.password !== 'string' || !body.password.trim()) {
      throw new HttpException('Enter a valid email and password', HttpStatus.BAD_REQUEST);
    }
    const user = this.auth.authenticate(body.email.trim(), body.password);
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
  @Get('/topics')
  topicsList() {
    return this.topics.listActive();
  }

  @UseGuards(AuthGuard)
  @Get('/alerts')
  alerts(@Req() req: AuthenticatedRequest) {
    return this.alertsService.list(req.user);
  }

  @UseGuards(AuthGuard)
  @Post('/alerts')
  createAlert(@Req() req: AuthenticatedRequest, @Body() rawBody: unknown) {
    try {
      return this.alertsService.create(req.user, objectBody(rawBody));
    } catch (error) {
      if (error instanceof AlertAuthorizationError) {
        throw new HttpException(error.message, HttpStatus.FORBIDDEN);
      }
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
  updateAlert(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() rawBody: unknown) {
    try {
      const alert = this.alertsService.update(id, req.user, objectBody(rawBody));
      if (!alert) throw new HttpException('Alert not found', HttpStatus.NOT_FOUND);
      return alert;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (error instanceof AlertAuthorizationError) {
        throw new HttpException(error.message, HttpStatus.FORBIDDEN);
      }
      throw new HttpException(error instanceof Error ? error.message : 'Invalid alert', HttpStatus.BAD_REQUEST);
    }
  }

  @UseGuards(AuthGuard)
  @Delete('/alerts/:id')
  deleteAlert(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    try {
      if (!this.alertsService.delete(id, req.user)) throw new HttpException('Alert not found', HttpStatus.NOT_FOUND);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (error instanceof AlertAuthorizationError) {
        throw new HttpException(error.message, HttpStatus.FORBIDDEN);
      }
      throw new HttpException('Could not delete alert', HttpStatus.BAD_REQUEST);
    }
    return { status: 'deleted' };
  }

  @UseGuards(AuthGuard)
  @Get('/deliveries')
  deliveries(@Req() req: AuthenticatedRequest) {
    return this.deliveryHistory.list(req.user);
  }

  @UseGuards(AuthGuard)
  @Delete('/deliveries/history')
  clearDeliveryHistory(@Req() req: AuthenticatedRequest) {
    return { status: 'cleared', hidden: this.deliveryHistory.clearHistory(req.user) };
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
    @Get('/admin/topics')
    adminTopics(@Req() req: AuthenticatedRequest) {
      try {
        return this.topics.listAdmin(req.user);
      } catch (error) {
        throw this.topicError(error);
    }
    }

    @UseGuards(AuthGuard)
    @Post('/admin/topics')
    createTopic(@Req() req: AuthenticatedRequest, @Body() rawBody: unknown) {
      try {
        return this.topics.create(req.user, objectBody(rawBody));
      } catch (error) {
        throw this.topicError(error);
    }
    }

    @UseGuards(AuthGuard)
    @Patch('/admin/topics/:id')
    updateTopic(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() rawBody: unknown) {
      try {
        return this.topics.update(req.user, id, objectBody(rawBody));
      } catch (error) {
        throw this.topicError(error);
    }
    }

    @UseGuards(AuthGuard)
    @Delete('/admin/topics/:id')
    @HttpCode(HttpStatus.NO_CONTENT)
    deleteTopic(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
      try {
        this.topics.delete(req.user, id);
      } catch (error) {
        throw this.topicError(error);
    }
    }

    @UseGuards(AuthGuard)
    @Post('/admin/topics/:id/demo')
    async submitTopicDemo(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
      try {
        const event = await this.topics.demoEvent(req.user, id);
        return this.events.ingest(req.user, event);
      } catch (error) {
        throw this.topicError(error);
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
    return this.deliveryHistory.list(req.user);
  }

  @UseGuards(AuthGuard)
  @Get('/admin/users')
  adminUsers(@Req() req: AuthenticatedRequest) {
    try {
      return this.adminInspection.listUsers(req.user);
    } catch (error) {
      if (error instanceof AdminInspectionAuthorizationError) {
        throw new HttpException(error.message, HttpStatus.FORBIDDEN);
      }
      throw new HttpException('Could not inspect users', HttpStatus.BAD_REQUEST);
    }
  }

  @UseGuards(AuthGuard)
  @Get('/admin/events')
  adminEvents(@Req() req: AuthenticatedRequest) {
    try {
      return this.adminInspection.listEvents(req.user);
    } catch (error) {
      if (error instanceof AdminInspectionAuthorizationError) {
        throw new HttpException(error.message, HttpStatus.FORBIDDEN);
      }
      throw new HttpException('Could not inspect events', HttpStatus.BAD_REQUEST);
    }
  }

  @UseGuards(AuthGuard)
  @Get('/admin/matches')
  adminMatches(@Req() req: AuthenticatedRequest) {
    try {
      return this.adminInspection.listMatches(req.user);
    } catch (error) {
      if (error instanceof AdminInspectionAuthorizationError) {
        throw new HttpException(error.message, HttpStatus.FORBIDDEN);
      }
      throw new HttpException('Could not inspect alert matches', HttpStatus.BAD_REQUEST);
    }
  }

  private topicError(error: unknown): HttpException {
    if (error instanceof TopicInUseError) {
      return new HttpException(error.message, HttpStatus.CONFLICT);
    }
    if (error instanceof Error && error.message.includes('Administrator')) {
      return new HttpException(error.message, HttpStatus.FORBIDDEN);
    }
    if (error instanceof Error && error.message === 'Topic not found') {
      return new HttpException(error.message, HttpStatus.NOT_FOUND);
    }
    return new HttpException(error instanceof Error ? error.message : 'Invalid topic request', HttpStatus.BAD_REQUEST);
  }
}
