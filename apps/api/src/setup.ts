import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';

/** Shared by main.ts and the tests so both run the same configuration. */
export function configureApp(app: NestExpressApplication) {
  // The API is only reachable through the web containers, which forward the client IP.
  app.set('trust proxy', 1);

  // Where the webs reach the API over the internet (Render), the last hop is not
  // the visitor. They send the visitor's address with a shared secret.
  const secret = process.env.PROXY_SECRET;
  if (secret) {
    app.use((request: Request, _: Response, next: NextFunction) => {
      const client = request.headers['x-client-ip'];
      if (request.headers['x-proxy-secret'] === secret && typeof client === 'string') request.headers['x-forwarded-for'] = client;
      next();
    });
  }
  app.enableShutdownHooks();
}
