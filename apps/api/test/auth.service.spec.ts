import { AuthService } from '../src/auth/auth.service';
import { DatabaseService } from '../src/infrastructure/database/database.service';
import { createDatabase } from '../src/infrastructure/database/schema';

describe('AuthService', () => {
  let database: DatabaseService;

  beforeEach(() => {
    database = { connection: createDatabase(':memory:') } as DatabaseService;
  });

  afterEach(() => database.connection.close());

  it('seeds demo accounts and authenticates valid credentials without exposing password hashes', () => {
    const service = new AuthService(database);

    expect(service.authenticate('user@example.com', 'user-password')).toEqual({
      id: 'demo-user',
      email: 'user@example.com',
      role: 'user'
    });
    expect(service.findUser('user@example.com')).toEqual(expect.objectContaining({
      id: 'demo-user',
      password_hash: expect.any(String)
    }));
    expect(service.getUser('demo-user')).toEqual({
      id: 'demo-user',
      email: 'user@example.com',
      role: 'user'
    });
  });

  it('rejects invalid credentials and unknown users', () => {
    const service = new AuthService(database);

    expect(service.authenticate('user@example.com', 'wrong-password')).toBeUndefined();
    expect(service.authenticate('missing@example.com', 'user-password')).toBeUndefined();
    expect(service.getUser('missing')).toBeUndefined();
  });
});
