import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

// The web app lives in web/ and imports the shared scene code from src/.
// base './' keeps asset paths relative, so the built folder works when served from any path.
export default defineConfig({
  root: __dirname,
  base: './',
  plugins: [react()],
  server: {fs: {allow: ['..']}},
  build: {outDir: 'dist', emptyOutDir: true},
});
