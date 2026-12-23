import { defineConfig } from 'vite';
// GitHub Pages project site served at https://shangle.me/family/
export default defineConfig({ base: '/family/', build: { chunkSizeWarningLimit: 900 } });
