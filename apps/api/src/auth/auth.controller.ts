import {
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Post,
  Req,
  Res,
  ValidationPipe
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiCookieAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { JwtService } from '@nestjs/jwt';
import { AuthCookieService } from './auth-cookie.service';
import { AuthService } from './auth.service';
import { AuthGuard, AuthenticatedRequest } from '../auth.guard';
import { UseGuards } from '@nestjs/common';
import { LoginRequestDto } from './dto/login-request.dto';
import { ErrorResponseDto, StatusResponseDto } from '../http/response.dto';
import { objectBody } from '../http/request-body';
import { isValidEmail } from '../input-validation';

@ApiTags('Authentication')
@Controller()
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly authCookies: AuthCookieService,
    private readonly jwt: JwtService
  ) {}

  @Post('/auth/login')
  @ApiOperation({ summary: 'Authenticate and set the HttpOnly session cookie' })
  @ApiBody({ type: LoginRequestDto })
  @ApiResponse({ status: 200, description: 'Authenticated user and session cookie' })
  @ApiResponse({ status: 400, type: ErrorResponseDto })
  @ApiResponse({ status: 401, type: ErrorResponseDto })
  login(@Body(new ValidationPipe({ expectedType: LoginRequestDto, whitelist: true, transform: true })) rawBody: unknown, @Res({ passthrough: true }) response: Response) {
    const body = objectBody(rawBody) as { email?: string; password?: string };
    if (typeof body.email !== 'string' || !isValidEmail(body.email.trim()) ||
        typeof body.password !== 'string' || !body.password.trim()) {
      throw new HttpException('Enter a valid email and password', HttpStatus.BAD_REQUEST);
    }
    const user = this.auth.authenticate(body.email.trim(), body.password);
    if (!user) throw new HttpException('Invalid credentials', HttpStatus.UNAUTHORIZED);
    this.authCookies.setToken(response, this.jwt.sign({ sub: user.id, role: user.role }));
    return { user };
  }

  @Post('/auth/logout')
  @ApiOperation({ summary: 'Clear the current session cookie' })
  @ApiResponse({ status: 200, type: StatusResponseDto })
  logout(@Res({ passthrough: true }) response: Response) {
    this.authCookies.clearToken(response);
    return { status: 'signed_out' };
  }

  @UseGuards(AuthGuard)
  @Get('/me')
  @ApiCookieAuth()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the authenticated user' })
  @ApiResponse({ status: 401, type: ErrorResponseDto })
  me(@Req() req: AuthenticatedRequest) {
    return req.user;
  }
}
