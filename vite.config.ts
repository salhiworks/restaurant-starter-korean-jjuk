// Jjuk — The cheese pull. The mode is chosen by the command:
//   npm run dev         → preview (no credentials, simulated orders, no dashboard)
//   npm run build:demo  → public demo (dashboard included, simulated orders, noindex)
//   npm run build       → production (needs VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY)
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { restaurantEngine } from '@profitstudio/restaurant-engine/vite';

const port = 5780; // change with --port
export default defineConfig({
  plugins: [
    react(),
    restaurantEngine({ starterId: 'korean-jjuk', fixture: './src/demo/fixture.json' }),
  ],
  server: { host: '127.0.0.1', port, strictPort: true },
  preview: { host: '127.0.0.1', port, strictPort: true },
  build: { sourcemap: false, chunkSizeWarningLimit: 700 },
  clearScreen: false,
});
