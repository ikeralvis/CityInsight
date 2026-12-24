import type { NestExpressApplication } from '@nestjs/platform-express';

/** Shared by main.ts and the tests so both run the same configuration. */
export function configureApp(app: NestExpressApplication) {
  // The API is only reachable through the web containers, which forward the client IP.
  app.set('trust proxy', 1);
  app.enableShutdownHooks();
}
