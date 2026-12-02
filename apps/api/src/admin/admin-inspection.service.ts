import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../infrastructure/database/database.service';
import { AuthUser } from '../types';

export class AdminInspectionAuthorizationError extends Error {}

@Injectable()
export class AdminInspectionService {
  constructor(private readonly database: DatabaseService) {}

  listUsers(user: AuthUser): Record<string, unknown>[] {
    this.requireAdmin(user);
    return this.database.connection.prepare(
      'SELECT id, email, role, created_at AS createdAt FROM users ORDER BY created_at DESC'
    ).all() as Record<string, unknown>[];
  }

  listEvents(user: AuthUser): Record<string, unknown>[] {
    this.requireAdmin(user);
    return this.database.connection.prepare(
      `SELECT e.*,
          (SELECT COUNT(*) FROM alert_matches m WHERE m.event_id = e.id) AS matchCount,
          (SELECT COUNT(*) FROM notification_deliveries d WHERE d.event_id = e.id) AS deliveryCount
       FROM events e
       ORDER BY e.received_at DESC`
    ).all() as Record<string, unknown>[];
  }

  listMatches(user: AuthUser): Record<string, unknown>[] {
    this.requireAdmin(user);
    return this.database.connection.prepare(
      `SELECT m.id, m.event_id AS eventId, m.alert_id AS alertId,
          e.title AS eventTitle, e.category AS eventCategory,
          a.name AS alertName, u.email AS ownerEmail,
          m.matched, m.reason, m.created_at AS createdAt
       FROM alert_matches m
       JOIN events e ON e.id = m.event_id
       JOIN alerts a ON a.id = m.alert_id
       JOIN users u ON u.id = a.user_id
       ORDER BY m.created_at DESC`
    ).all() as Record<string, unknown>[];
  }

  private requireAdmin(user: AuthUser): void {
    if (user.role !== 'admin') throw new AdminInspectionAuthorizationError('Administrator access required');
  }
}
