import { join } from 'path';
import { DataSource } from 'typeorm';

/**
 * DataSource for the TypeORM CLI and standalone scripts, built from the
 * current `process.env` (never synchronizes the schema).
 */
export function createDataSource(env: NodeJS.ProcessEnv = process.env) {
  return new DataSource({
    type: 'postgres',
    host: env.DB_HOST,
    port: Number(env.DB_PORT ?? 5432),
    username: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    entities: [join(__dirname, '..', '**', '*.entity.{ts,js}')],
    migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
  });
}

export default createDataSource();
