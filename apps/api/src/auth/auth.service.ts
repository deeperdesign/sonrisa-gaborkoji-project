import { Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { DatabaseService } from '../infrastructure/database/database.service';
import { AuthUser, Role } from '../types';

type StoredUser = AuthUser & { password_hash: string };

@Injectable()
export class AuthService {
  constructor(private readonly database: DatabaseService) {
    this.seedDemoUsers();
  }

  findUser(email: string): StoredUser | undefined {
    return this.database.connection
      .prepare('SELECT id, email, role, password_hash FROM users WHERE email = ?')
      .get(email) as StoredUser | undefined;
  }

  getUser(id: string): AuthUser | undefined {
    return this.database.connection
      .prepare('SELECT id, email, role FROM users WHERE id = ?')
      .get(id) as AuthUser | undefined;
  }

  authenticate(email: string, password: string): AuthUser | undefined {
    const user = this.findUser(email);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) return undefined;
    return { id: user.id, email: user.email, role: user.role };
  }

  private seedDemoUsers(): void {
    const count = this.database.connection
      .prepare('SELECT COUNT(*) as count FROM users')
      .get() as { count: number };
    if (count.count > 0) return;

    const now = new Date().toISOString();
    const insert = this.database.connection.prepare(
      'INSERT INTO users (id, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    insert.run('demo-user', 'user@example.com', bcrypt.hashSync('user-password', 10), 'user' satisfies Role, now);
    insert.run('demo-admin', 'admin@example.com', bcrypt.hashSync('admin-password', 10), 'admin' satisfies Role, now);
  }
}
