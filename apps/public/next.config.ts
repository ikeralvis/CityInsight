import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { fileURLToPath } from 'node:url';

const config: NextConfig = {
  output: 'standalone',
  // Monorepo root, so the standalone bundle includes workspace packages.
  outputFileTracingRoot: fileURLToPath(new URL('../../', import.meta.url)),
};

export default createNextIntlPlugin()(config);
