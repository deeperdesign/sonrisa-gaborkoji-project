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
  UseGuards
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { AppService } from './app.service';
import { AuthGuard, AuthenticatedRequest } from './auth.guard';
import { NormalizedEvent } from './types';

@Controller()
export class AppController {
  constructor(
    private readonly app: AppService,
    private readonly jwt: JwtService
  ) {}

  @Get('/health')
  health() {
    return { status: 'ok', providerMode: process.env.PROVIDER_MODE ?? 'local' };
  }

  @Post('/auth/login')
  login(@Body() body: { email?: string; password?: string }) {
    const user = body.email ? this.app.findUser(body.email) : undefined;
    if (!user || !body.password || !bcrypt.compareSync(body.password, user.password_hash)) {
      throw new HttpException('Invalid credentials', HttpStatus.UNAUTHORIZED);
    }
    return {
      accessToken: this.jwt.sign({ sub: user.id, role: user.role }),
      user: { id: user.id, email: user.email, role: user.role }
    };
  }

  @UseGuards(AuthGuard)
  @Get('/me')
  me(@Req() req: AuthenticatedRequest) {
    return req.user;
  }

  @UseGuards(AuthGuard)
  @Get('/alerts')
  alerts(@Req() req: AuthenticatedRequest) {
    return this.app.listAlerts(req.user);
  }

  @UseGuards(AuthGuard)
  @Post('/alerts')
  createAlert(@Req() req: AuthenticatedRequest, @Body() body: Record<string, unknown>) {
    try {
      return this.app.createAlert(req.user, body);
    } catch (error) {
      throw new HttpException(error instanceof Error ? error.message : 'Invalid alert', HttpStatus.BAD_REQUEST);
    }
  }

  @UseGuards(AuthGuard)
  @Get('/alerts/:id')
  alert(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    const alert = this.app.getAlert(id, req.user);
    if (!alert) throw new HttpException('Alert not found', HttpStatus.NOT_FOUND);
    return alert;
  }

  @UseGuards(AuthGuard)
  @Patch('/alerts/:id')
  updateAlert(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() body: Record<string, unknown>) {
    try {
      const alert = this.app.updateAlert(id, req.user, body);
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
    if (!this.app.deleteAlert(id, req.user)) throw new HttpException('Alert not found', HttpStatus.NOT_FOUND);
    return { status: 'deleted' };
  }

  @UseGuards(AuthGuard)
  @Get('/deliveries')
  deliveries(@Req() req: AuthenticatedRequest) {
    return this.app.listDeliveries(req.user);
  }

  @UseGuards(AuthGuard)
  @Post('/admin/events')
  async ingestEvent(@Req() req: AuthenticatedRequest, @Body() event: NormalizedEvent) {
    try {
      return await this.app.ingestEvent(req.user, event);
    } catch (error) {
      const status = error instanceof Error && error.message.includes('Administrator') ? HttpStatus.FORBIDDEN : HttpStatus.BAD_REQUEST;
      throw new HttpException(error instanceof Error ? error.message : 'Invalid event', status);
    }
  }

  @UseGuards(AuthGuard)
  @Get('/admin/alerts')
  adminAlerts(@Req() req: AuthenticatedRequest) {
    if (req.user.role !== 'admin') throw new HttpException('Administrator access required', HttpStatus.FORBIDDEN);
    return this.app.listAlerts(req.user);
  }

  @UseGuards(AuthGuard)
  @Get('/admin/deliveries')
  adminDeliveries(@Req() req: AuthenticatedRequest) {
    if (req.user.role !== 'admin') throw new HttpException('Administrator access required', HttpStatus.FORBIDDEN);
    return this.app.listDeliveries(req.user);
  }
}
