import { AuthCookieService } from '../src/auth/auth-cookie.service';
import { Response } from 'express';

describe('AuthCookieService', () => {
  const service = new AuthCookieService();

  it('reads the configured session cookie from a request', () => {
    const request = {
      headers: {
        cookie: 'theme=dark; world_alerts_session=signed%2Btoken'
      }
    } as never;

    expect(service.readToken(request)).toBe('signed+token');
  });

  it('ignores malformed cookie encoding', () => {
    const request = {
      headers: { cookie: 'world_alerts_session=%invalid' }
    } as never;

    expect(service.readToken(request)).toBeUndefined();
  });

  it('sets a protected two-hour session cookie', () => {
    const response = { cookie: jest.fn() };

    service.setToken(response as unknown as Response, 'signed-token');

    expect(response.cookie).toHaveBeenCalledWith('world_alerts_session', 'signed-token', {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: '/',
      maxAge: 7200000
    });
  });

  it('clears the session cookie with matching scope attributes', () => {
    const response = { clearCookie: jest.fn() };

    service.clearToken(response as unknown as Response);

    expect(response.clearCookie).toHaveBeenCalledWith('world_alerts_session', {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: '/'
    });
  });
});
