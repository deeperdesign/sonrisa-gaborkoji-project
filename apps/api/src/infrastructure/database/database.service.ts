import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Database from 'better-sqlite3';
import { createDatabase } from './schema';
import { config } from '../../config';

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  readonly connection: Database.Database;

  constructor() {
    this.connection = createDatabase(config.databasePath);
  }

  onModuleDestroy(): void {
    this.connection.close();
  }
}
