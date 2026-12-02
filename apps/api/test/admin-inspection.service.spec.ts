import { AdminInspectionAuthorizationError, AdminInspectionService } from '../src/admin/admin-inspection.service';
import { DatabaseService } from '../src/infrastructure/database/database.service';
import { createDatabase } from '../src/infrastructure/database/schema';
import { AuthUser } from '../src/types';

describe('AdminInspectionService', () => {
  let database: DatabaseService;
  let service: AdminInspectionService;
  const admin: AuthUser = { id: 'admin-1', email: 'admin@example.com', role: 'admin' };
  const user: AuthUser = { id: 'user-1', email: 'user@example.com', role: 'user' };
  const now = '2026-12-02T18:00:00.000Z';

  beforeEach(() => {
    database = { connection: createDatabase(':memory:') } as DatabaseService;
    database.connection.prepare(
      'INSERT INTO users (id,email,password_hash,role,created_at) VALUES (?,?,?,?,?)'
    ).run(admin.id, admin.email, 'test', admin.role, now);
    database.connection.prepare(
      'INSERT INTO users (id,email,password_hash,role,created_at) VALUES (?,?,?,?,?)'
    ).run(user.id, user.email, 'test', user.role, now);
    database.connection.prepare(
      'INSERT INTO alerts (id,user_id,name,category,conditions_json,enabled,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)'
    ).run('alert-1', user.id, 'News alert', 'breaking_news', '{"keywords":["news"]}', 1, now, now);
    database.connection.prepare(
      'INSERT INTO events (id,source_event_id,category,title,summary,occurred_at,received_at) VALUES (?,?,?,?,?,?,?)'
    ).run('event-1', 'source-1', 'breaking_news', 'News', 'Summary', now, now);
    database.connection.prepare(
      'INSERT INTO alert_matches (id,event_id,alert_id,matched,reason,created_at) VALUES (?,?,?,?,?,?)'
    ).run('match-1', 'event-1', 'alert-1', 1, 'keywords=true', now);
    service = new AdminInspectionService(database);
  });

  afterEach(() => database.connection.close());

  it('lists users, events, and matches for administrators', () => {
    expect(service.listUsers(admin)).toHaveLength(2);
    expect(service.listEvents(admin)[0]).toEqual(expect.objectContaining({ id: 'event-1', matchCount: 1 }));
    expect(service.listMatches(admin)[0]).toEqual(expect.objectContaining({
      eventId: 'event-1',
      alertId: 'alert-1',
      ownerEmail: user.email,
      matched: 1
    }));
  });

  it('rejects non-administrator inspection', () => {
    expect(() => service.listUsers(user)).toThrow(AdminInspectionAuthorizationError);
    expect(() => service.listEvents(user)).toThrow(AdminInspectionAuthorizationError);
    expect(() => service.listMatches(user)).toThrow(AdminInspectionAuthorizationError);
  });
});
