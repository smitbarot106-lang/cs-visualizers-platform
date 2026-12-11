// @ts-check
import { defineConfig } from 'astro/config';
import { securityAndSeoIntegration } from './scripts/build-security.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://cs-visualizers-platform.smitbarot106.workers.dev',
  output: 'static',
  build: {
    inlineStylesheets: 'never',
  },
  integrations: [securityAndSeoIntegration()],
  server: {
    host: '127.0.0.1', // Local loopback only for privacy and security
    port: 4321,
  },
});
