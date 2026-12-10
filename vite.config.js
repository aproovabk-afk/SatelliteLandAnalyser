import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/nominatim-api': {
        target: 'https://nominatim.openstreetmap.org',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/nominatim-api/, ''),
        headers: {
          'User-Agent': 'BhoomiScanKarnataka/1.0 (agricultural-advisor-app)',
          Referer: 'http://localhost:5173/',
        },
      },
      '/photon-api': {
        target: 'https://photon.komoot.io',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/photon-api/, ''),
        headers: {
          'User-Agent': 'BhoomiScanKarnataka/1.0 (agricultural-advisor-app)',
          Referer: 'http://localhost:5173/',
        },
      },
      '/bharatmap-api': {
        target: 'https://mapservice.gov.in',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/bharatmap-api/, ''),
      },
      '/kgis-api': {
        target: 'https://kgis.ksrsac.in',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/kgis-api/, ''),
      },
    },
  },
});