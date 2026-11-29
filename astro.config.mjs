import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  server: { host: true },
  // Astro's origin check sees the container's own port, not the published one; src/middleware.ts does the check.
  security: { checkOrigin: false },
  devToolbar: { enabled: false },
});
