import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { AuthService } from './auth/auth.service';
import { AuthCookieService } from './auth/auth-cookie.service';
import { AuthUser } from './types';

export interface AuthenticatedRequest extends Request {
  user: AuthUser;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly auth: AuthService,
    private readonly cookies: AuthCookieService
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;
    const token = header?.startsWith('Bearer ')
      ? header.slice(7)
      : this.cookies.readToken(request);
    if (!token) throw new UnauthorizedException('Authentication required');
    try {
      const payload = this.jwt.verify<{ sub: string }>(token);
      const user = this.auth.getUser(payload.sub);
      if (!user) throw new UnauthorizedException('User no longer exists');
      request.user = user;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
