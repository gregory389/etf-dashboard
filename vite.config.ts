import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Nur für Tests: SNAPSHOT_FILE ersetzt den eingebetteten Datenstand (z. B. durch synthetische Testdaten).
const snapshotOverride = process.env.SNAPSHOT_FILE;

export default defineConfig({
  base: './',
  resolve: snapshotOverride ? { alias: [{ find: /^\.\/data\/snapshot\.json$/, replacement: snapshotOverride }] } : undefined,
  plugins: [react(), tailwindcss(), viteSingleFile()],
  build: { outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 4000 },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
