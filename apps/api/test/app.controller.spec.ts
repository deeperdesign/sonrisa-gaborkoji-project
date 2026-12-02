import { AppController } from '../src/app.controller';
import { AuthUser } from '../src/types';

describe('AppController request boundaries', () => {
  const user: AuthUser = { id: 'user-1', email: 'user@example.com', role: 'user' };
  const request = { user } as never;
  const response = {} as never;

  function controller(): AppController {
    return new AppController(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never
    );
  }

  it('rejects a null login body with a bad-request exception', () => {
    expect(() => controller().login(null, response)).toThrow('Request body must be an object');
  });

  it('rejects primitive alert bodies before invoking the service', () => {
    expect(() => controller().createAlert(request, 'invalid')).toThrow('Request body must be an object');
  });

  it('rejects array topic bodies before invoking the service', () => {
    expect(() => controller().createTopic(request, [])).toThrow('Request body must be an object');
  });
});
