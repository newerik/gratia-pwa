import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';

const { version } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf-8')
) as { version: string };

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const isTauri = Boolean(process.env.TAURI_ENV_PLATFORM || process.env.TAURI_ENV);
  const host = process.env.TAURI_DEV_HOST;

  return {
    clearScreen: false,
    base: isTauri ? '/' : env.VITE_BASE_URL || '/',
    envPrefix: ['VITE_', 'TAURI_ENV_*'],
    define: {
      __APP_VERSION__: JSON.stringify(version),
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      strictPort: true,
      host: host || false,
      hmr: host
        ? {
            protocol: 'ws',
            host,
            port: 5174,
          }
        : undefined,
      watch: {
        ignored: ['**/src-tauri/**'],
      },
    },
    plugins: [
      react(),
      VitePWA({
        disable: isTauri,
        registerType: 'autoUpdate',
        injectRegister: 'auto',

        pwaAssets: {
          disabled: isTauri,
          config: true,
        },

        manifest: {
          name: 'Gratia - gratitude journal',
          short_name: 'Gratia',
          description: 'Gratia - gratitude journal',
          theme_color: '#ffffff',
        },

        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico,json}'],
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
        },

        devOptions: {
          enabled: false,
          navigateFallback: 'index.html',
          suppressWarnings: true,
          type: 'module',
        },
      }),
    ],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'react-vendor',
                test: /node_modules[\\/](react|react-dom|react-router|react-router-dom)[\\/]/,
              },
              {
                name: 'date-vendor',
                test: /node_modules[\\/](date-fns|@mui[\\/]x-date-pickers)[\\/]/,
              },
              {
                name: 'mui-vendor',
                test: /node_modules[\\/](@mui[\\/](material|icons-material)|@emotion[\\/](react|styled))[\\/]/,
              },
            ],
          },
        },
      },
    },
  };
});
