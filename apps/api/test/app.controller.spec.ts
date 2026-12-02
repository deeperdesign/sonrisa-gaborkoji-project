import { AlertsController } from '../src/alerts/alerts.controller';
import { AuthController } from '../src/auth/auth.controller';
import { AdminController } from '../src/admin/admin.controller';
import { AuthUser } from '../src/types';

describe('HTTP controller request boundaries', () => {
  const user: AuthUser = { id: 'user-1', email: 'user@example.com', role: 'user' };
  const request = { user } as never;
  const response = {} as never;

  it('rejects a null login body with a bad-request exception', () => {
    expect(() => new AuthController({} as never, {} as never, {} as never).login(null, response)).toThrow('Request body must be an object');
  });

  it('rejects primitive alert bodies before invoking the service', () => {
    expect(() => new AlertsController({} as never).createAlert(request, 'invalid')).toThrow('Request body must be an object');
  });

  it('rejects array topic bodies before invoking the service', () => {
    expect(() => new AdminController({} as never, {} as never, {} as never, {} as never, {} as never).createTopic(request, [])).toThrow('Request body must be an object');
  });
});
