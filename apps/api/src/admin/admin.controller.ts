import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
  ValidationPipe
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiCookieAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthGuard, AuthenticatedRequest } from '../auth.guard';
import { EventProcessingService } from '../events/event-processing.service';
import { NormalizedEventDto } from '../events/dto/normalized-event.dto';
import { ErrorResponseDto } from '../http/response.dto';
import { objectBody } from '../http/request-body';
import { AdminInspectionAuthorizationError, AdminInspectionService } from './admin-inspection.service';
import { AlertService } from '../alerts/alert.service';
import { TopicInUseError, TopicService } from '../topics/topic.service';
import { TopicCreateRequestDto, TopicUpdateRequestDto } from '../topics/dto/topic-request.dto';
import { DeliveryHistoryService } from '../notifications/delivery-history.service';

@ApiTags('Administration')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('/admin')
export class AdminController {
  constructor(
    private readonly events: EventProcessingService,
    private readonly topics: TopicService,
    private readonly alerts: AlertService,
    private readonly deliveries: DeliveryHistoryService,
    private readonly inspection: AdminInspectionService
  ) {}

  @Post('/events')
  @ApiOperation({ summary: 'Ingest a normalized event as an administrator' })
  @ApiBody({ type: NormalizedEventDto })
  @ApiResponse({ status: 400, type: ErrorResponseDto })
  @ApiResponse({ status: 403, type: ErrorResponseDto })
  async ingestEvent(@Req() req: AuthenticatedRequest, @Body(new ValidationPipe({ expectedType: NormalizedEventDto, whitelist: true, transform: true })) event: NormalizedEventDto) {
    try {
      return await this.events.ingest(req.user, event);
    } catch (error) {
      const status = error instanceof Error && error.message.includes('Administrator') ? HttpStatus.FORBIDDEN : HttpStatus.BAD_REQUEST;
      throw new HttpException(error instanceof Error ? error.message : 'Invalid event', status);
    }
  }

  @Get('/topics')
  @ApiOperation({ summary: 'List all topics for administrators' })
  adminTopics(@Req() req: AuthenticatedRequest) {
    try {
      return this.topics.listAdmin(req.user);
    } catch (error) {
      throw this.topicError(error);
    }
  }

  @Post('/topics')
  @ApiOperation({ summary: 'Create a topic as an administrator' })
  @ApiBody({ type: TopicCreateRequestDto })
  @ApiResponse({ status: 400, type: ErrorResponseDto })
  createTopic(@Req() req: AuthenticatedRequest, @Body(new ValidationPipe({ expectedType: TopicCreateRequestDto, whitelist: true, transform: true })) rawBody: unknown) {
    try {
      return this.topics.create(req.user, objectBody(rawBody));
    } catch (error) {
      throw this.topicError(error);
    }
  }

  @Patch('/topics/:id')
  @ApiOperation({ summary: 'Update a topic as an administrator' })
  @ApiParam({ name: 'id', example: 'topic-id' })
  @ApiBody({ type: TopicUpdateRequestDto })
  updateTopic(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body(new ValidationPipe({ expectedType: TopicUpdateRequestDto, whitelist: true, transform: true })) rawBody: unknown) {
    try {
      return this.topics.update(req.user, id, objectBody(rawBody));
    } catch (error) {
      throw this.topicError(error);
    }
  }

  @Delete('/topics/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a topic as an administrator' })
  @ApiParam({ name: 'id', example: 'topic-id' })
  @ApiResponse({ status: 204, description: 'Topic deleted' })
  @ApiResponse({ status: 409, type: ErrorResponseDto })
  deleteTopic(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    try {
      this.topics.delete(req.user, id);
    } catch (error) {
      throw this.topicError(error);
    }
  }

  @Post('/topics/:id/demo')
  @ApiOperation({ summary: 'Submit a deterministic topic demo event' })
  @ApiParam({ name: 'id', example: 'topic-id' })
  async submitTopicDemo(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    try {
      const event = await this.topics.demoEvent(req.user, id);
      return this.events.ingest(req.user, event);
    } catch (error) {
      throw this.topicError(error);
    }
  }

  @Get('/alerts')
  @ApiOperation({ summary: 'Inspect alerts with destinations redacted' })
  adminAlerts(@Req() req: AuthenticatedRequest) {
    this.requireAdmin(req);
    return this.alerts.list(req.user);
  }

  @Get('/deliveries')
  @ApiOperation({ summary: 'Inspect delivery history' })
  adminDeliveries(@Req() req: AuthenticatedRequest) {
    this.requireAdmin(req);
    return this.deliveries.list(req.user);
  }

  @Get('/users')
  @ApiOperation({ summary: 'Inspect users' })
  adminUsers(@Req() req: AuthenticatedRequest) {
    try {
      return this.inspection.listUsers(req.user);
    } catch (error) {
      if (error instanceof AdminInspectionAuthorizationError) throw new HttpException(error.message, HttpStatus.FORBIDDEN);
      throw new HttpException('Could not inspect users', HttpStatus.BAD_REQUEST);
    }
  }

  @Get('/events')
  @ApiOperation({ summary: 'Inspect processed events' })
  adminEvents(@Req() req: AuthenticatedRequest) {
    try {
      return this.inspection.listEvents(req.user);
    } catch (error) {
      if (error instanceof AdminInspectionAuthorizationError) throw new HttpException(error.message, HttpStatus.FORBIDDEN);
      throw new HttpException('Could not inspect events', HttpStatus.BAD_REQUEST);
    }
  }

  @Get('/matches')
  @ApiOperation({ summary: 'Inspect alert matches' })
  adminMatches(@Req() req: AuthenticatedRequest) {
    try {
      return this.inspection.listMatches(req.user);
    } catch (error) {
      if (error instanceof AdminInspectionAuthorizationError) throw new HttpException(error.message, HttpStatus.FORBIDDEN);
      throw new HttpException('Could not inspect alert matches', HttpStatus.BAD_REQUEST);
    }
  }

  private requireAdmin(req: AuthenticatedRequest): void {
    if (req.user.role !== 'admin') throw new HttpException('Administrator access required', HttpStatus.FORBIDDEN);
  }

  private topicError(error: unknown): HttpException {
    if (error instanceof TopicInUseError) return new HttpException(error.message, HttpStatus.CONFLICT);
    if (error instanceof Error && error.message.includes('Administrator')) return new HttpException(error.message, HttpStatus.FORBIDDEN);
    if (error instanceof Error && error.message === 'Topic not found') return new HttpException(error.message, HttpStatus.NOT_FOUND);
    return new HttpException(error instanceof Error ? error.message : 'Invalid topic request', HttpStatus.BAD_REQUEST);
  }
}
