import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../infrastructure/database/database.service';
import { AuthUser } from '../types';

@Injectable()
export class DeliveryHistoryService {
  constructor(private readonly database: DatabaseService) {}

  list(user: AuthUser): Record<string, unknown>[] {
    const viewerKey = this.viewerKey(user);
    const sql = user.role === 'admin'
      ? `SELECT d.*, a.name AS alert_name, COALESCE(t.name, a.category) AS topic_name,
          d.provider_type AS channel, d.updated_at AS timestamp
         FROM notification_deliveries d
         JOIN alerts a ON a.id = d.alert_id
         LEFT JOIN topics t ON t.id = COALESCE(a.topic_id, (SELECT id FROM topics WHERE slug = a.category))
         LEFT JOIN delivery_history_hidden h ON h.delivery_id = d.id AND h.viewer_key = ?
         WHERE h.delivery_id IS NULL
         ORDER BY d.created_at DESC`
      : `SELECT d.*, a.name AS alert_name, COALESCE(t.name, a.category) AS topic_name,
          d.provider_type AS channel, d.updated_at AS timestamp
         FROM notification_deliveries d
         JOIN alerts a ON a.id = d.alert_id
         LEFT JOIN topics t ON t.id = COALESCE(a.topic_id, (SELECT id FROM topics WHERE slug = a.category))
         LEFT JOIN delivery_history_hidden h ON h.delivery_id = d.id AND h.viewer_key = ?
         WHERE h.delivery_id IS NULL AND a.user_id = ? ORDER BY d.created_at DESC`;
    return (user.role === 'admin'
      ? this.database.connection.prepare(sql).all(viewerKey)
      : this.database.connection.prepare(sql).all(viewerKey, user.id)) as Record<string, unknown>[];
  }

  clearHistory(user: AuthUser): number {
    const viewerKey = this.viewerKey(user);
    const select = user.role === 'admin'
      ? 'SELECT d.id FROM notification_deliveries d'
      : 'SELECT d.id FROM notification_deliveries d JOIN alerts a ON a.id = d.alert_id WHERE a.user_id = ?';
    const deliveries = (user.role === 'admin'
      ? this.database.connection.prepare(select).all()
      : this.database.connection.prepare(select).all(user.id)) as { id: string }[];
    const insert = this.database.connection.prepare(
      'INSERT OR IGNORE INTO delivery_history_hidden (delivery_id, viewer_key) VALUES (?, ?)'
    );
    return this.database.connection.transaction(() => {
      let hidden = 0;
      for (const delivery of deliveries) hidden += insert.run(delivery.id, viewerKey).changes;
      return hidden;
    })();
  }

  private viewerKey(user: AuthUser): string {
    return user.role === 'admin' ? 'admin' : `user:${user.id}`;
  }
}
