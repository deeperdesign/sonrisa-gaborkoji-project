import { Injectable } from '@nestjs/common';
import { Request, Response } from 'express';
import { config } from '../config';

const SESSION_MAX_AGE_MS = 2 * 60 * 60 * 1000;

@Injectable()
export class AuthCookieService {
  readToken(request: Request): string | undefined {
    const header = request.headers.cookie;
    if (!header) return undefined;
    const cookie = header.split(';').map((part) => part.trim())
      .find((part) => part.startsWith(`${config.authCookieName}=`));
    if (!cookie) return undefined;
    try {
      return decodeURIComponent(cookie.slice(config.authCookieName.length + 1));
    } catch {
      return undefined;
    }
  }

  setToken(response: Response, token: string): void {
    response.cookie(config.authCookieName, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.authCookieSecure,
      path: '/',
      maxAge: SESSION_MAX_AGE_MS
    });
  }

  clearToken(response: Response): void {
    response.clearCookie(config.authCookieName, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.authCookieSecure,
      path: '/'
    });
  }
}
