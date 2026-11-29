import { ConfigService } from '@nestjs/config';

/**
 * Allowed CORS origins: the comma-separated `CORS_ORIGINS` list, otherwise any
 * origin outside production. Shared by the HTTP server and the websocket gateways.
 */
export function corsOrigin(config: ConfigService): string[] | boolean {
  const origins = config.get<string>('CORS_ORIGINS');
  if (origins) {
    return origins
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
  }
  return config.get<string>('NODE_ENV') !== 'production';
}
