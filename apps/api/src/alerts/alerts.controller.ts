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
  UseGuards,
  ValidationPipe
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiCookieAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AlertAuthorizationError, AlertService } from './alert.service';
import { AuthGuard, AuthenticatedRequest } from '../auth.guard';
import { objectBody } from '../http/request-body';
import { AlertCreateRequestDto, AlertUpdateRequestDto } from './dto/alert-request.dto';
import { ErrorResponseDto, StatusResponseDto } from '../http/response.dto';

@ApiTags('Alerts')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller()
export class AlertsController {
  constructor(private readonly alerts: AlertService) {}

  @Get('/alerts')
  @ApiOperation({ summary: 'List alerts visible to the authenticated user' })
  alertsList(@Req() req: AuthenticatedRequest) {
    return this.alerts.list(req.user);
  }

  @Post('/alerts')
  @ApiOperation({ summary: 'Create a user alert' })
  @ApiBody({ type: AlertCreateRequestDto })
  @ApiResponse({ status: 400, type: ErrorResponseDto })
  @ApiResponse({ status: 403, type: ErrorResponseDto })
  createAlert(@Req() req: AuthenticatedRequest, @Body(new ValidationPipe({ expectedType: AlertCreateRequestDto, whitelist: true, transform: true })) rawBody: unknown) {
    try {
      return this.alerts.create(req.user, objectBody(rawBody));
    } catch (error) {
      if (error instanceof AlertAuthorizationError) throw new HttpException(error.message, HttpStatus.FORBIDDEN);
      throw new HttpException(error instanceof Error ? error.message : 'Invalid alert', HttpStatus.BAD_REQUEST);
    }
  }

  @Get('/alerts/:id')
  @ApiOperation({ summary: 'Get one visible alert' })
  @ApiParam({ name: 'id', example: 'alert-id' })
  @ApiResponse({ status: 404, type: ErrorResponseDto })
  alert(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    const alert = this.alerts.get(id, req.user);
    if (!alert) throw new HttpException('Alert not found', HttpStatus.NOT_FOUND);
    return alert;
  }

  @Patch('/alerts/:id')
  @ApiOperation({ summary: 'Update an owned alert or change status as an administrator' })
  @ApiParam({ name: 'id', example: 'alert-id' })
  @ApiBody({ type: AlertUpdateRequestDto })
  @ApiResponse({ status: 400, type: ErrorResponseDto })
  @ApiResponse({ status: 403, type: ErrorResponseDto })
  @ApiResponse({ status: 404, type: ErrorResponseDto })
  updateAlert(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body(new ValidationPipe({ expectedType: AlertUpdateRequestDto, whitelist: true, transform: true })) rawBody: unknown) {
    try {
      const alert = this.alerts.update(id, req.user, objectBody(rawBody));
      if (!alert) throw new HttpException('Alert not found', HttpStatus.NOT_FOUND);
      return alert;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (error instanceof AlertAuthorizationError) throw new HttpException(error.message, HttpStatus.FORBIDDEN);
      throw new HttpException(error instanceof Error ? error.message : 'Invalid alert', HttpStatus.BAD_REQUEST);
    }
  }

  @Delete('/alerts/:id')
  @ApiOperation({ summary: 'Delete an owned alert' })
  @ApiParam({ name: 'id', example: 'alert-id' })
  @ApiResponse({ status: 200, type: StatusResponseDto })
  deleteAlert(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    try {
      if (!this.alerts.delete(id, req.user)) throw new HttpException('Alert not found', HttpStatus.NOT_FOUND);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (error instanceof AlertAuthorizationError) throw new HttpException(error.message, HttpStatus.FORBIDDEN);
      throw new HttpException('Could not delete alert', HttpStatus.BAD_REQUEST);
    }
    return { status: 'deleted' };
  }
}
