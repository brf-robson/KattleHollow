import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {serviceWorkerPlugin} from './tools/serviceWorker.ts';

export default defineConfig(() => {
  return {
    // Relative base when building for the website, where the game lives under /play/.
    base: process.env.KATTLEHOLLOW_BASE ?? '/',
    define: {
      // Shown on the title screen.
      __APP_VERSION__: JSON.stringify(
        JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, 'package.json'), 'utf8')).version,
      ),
    },
    plugins: [
      react(),
      tailwindcss(),
      // Offline play: sw.js precaches the build (see tools/serviceWorker.ts).
      serviceWorkerPlugin(path.resolve(import.meta.dirname, 'public')),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      // The three chunk is ~600 KB by itself; warn only above that.
      chunkSizeWarningLimit: 700,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              // Three.js is ~600 KB and rarely changes: keep it in its own
              // chunk so the browser can cache it across game updates.
              {name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 2},
              {name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 1},
            ],
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
