import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,  // FE port
    proxy: {
      '/api': {
        target: 'http://localhost:3000', // BE port
        changeOrigin: true,
        secure: false,
        // optional: rewrite path nếu backend không có /api
        // rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  }
});
