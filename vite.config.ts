import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import { APP_ICONS, renderThemedIconSvg, type AppIconKey } from './src/types/iconPalettes.ts';

const { version } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf-8')
) as { version: string };

function themedIconsPlugin(baseUrl: string): Plugin {
  const faviconPath = fileURLToPath(new URL('./public/favicon.svg', import.meta.url));
  const normalizedBase = `/${baseUrl.replace(/^\/+|\/+$/g, '')}/`.replace(/\/+/g, '/');
  const escapedBase = normalizedBase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const iconRoutePattern = new RegExp(`^${escapedBase}icons/icon-(${APP_ICONS.join('|')})\\.svg$`);

  return {
    name: 'themed-icons',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = req.url?.split('?')[0];
        const match = pathname ? iconRoutePattern.exec(pathname) : null;
        if (!match?.[1]) {
          next();
          return;
        }

        const baseSvg = readFileSync(faviconPath, 'utf-8');
        const svg = renderThemedIconSvg(baseSvg, match[1] as AppIconKey);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'image/svg+xml');
        res.setHeader('Cache-Control', 'no-cache');
        res.end(svg);
      });
    },
    generateBundle() {
      const baseSvg = readFileSync(faviconPath, 'utf-8');
      for (const icon of APP_ICONS) {
        this.emitFile({
          type: 'asset',
          fileName: `icons/icon-${icon}.svg`,
          source: renderThemedIconSvg(baseSvg, icon),
        });
      }
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const isTauri = Boolean(process.env.TAURI_ENV_PLATFORM || process.env.TAURI_ENV);
  const host = process.env.TAURI_DEV_HOST;
  const base = isTauri ? '/' : env.VITE_BASE_URL || '/';

  return {
    clearScreen: false,
    base,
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
      themedIconsPlugin(base),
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
