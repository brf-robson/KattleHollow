import fs from 'fs';
import path from 'path';
import { createHash } from 'crypto';
import type { Plugin } from 'vite';

/**
 * Builds sw.js next to index.html: a small service worker that precaches the
 * whole game (every file of the build plus public/), so after the first visit
 * it opens and plays with no internet.
 *
 * - Pages (navigation): network first, so an online player always gets the
 *   newest version; offline, the cached index.html.
 * - Everything else: cache first (file names carry a content hash).
 * - Google Fonts: cached the first time they load.
 *
 * Written by hand instead of a plugin dependency: it is ~60 lines and works
 * with the relative base the website build uses (/play/).
 */
export function serviceWorkerPlugin(publicDir: string): Plugin {
  return {
    name: 'kattlehollow-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const files = new Set<string>(['./']);
      for (const name of Object.keys(bundle)) {
        if (name.endsWith('.map')) continue;
        files.add(`./${name}`);
      }
      if (fs.existsSync(publicDir)) {
        for (const name of fs.readdirSync(publicDir)) {
          if (fs.statSync(path.join(publicDir, name)).isFile()) files.add(`./${name}`);
        }
      }
      const list = [...files].sort();
      const version = createHash('sha256').update(list.join('\n')).digest('hex').slice(0, 12);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: serviceWorkerSource(version, list) });
    },
  };
}

export function serviceWorkerSource(version: string, files: string[]): string {
  return `// KattleHollow offline cache. Generated at build time: do not edit.
const VERSION = ${JSON.stringify(version)};
const CACHE = 'kattlehollow-' + VERSION;
const FONTS = 'kattlehollow-fonts';
const PRECACHE = ${JSON.stringify(files, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith('kattlehollow-') && k !== CACHE && k !== FONTS).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONTS).then((cache) =>
        cache.match(req).then(
          (hit) =>
            hit ||
            fetch(req).then((res) => {
              if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
              return res;
            }),
        ),
      ),
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) caches.open(CACHE).then((cache) => cache.put('./', res.clone()));
          return res;
        })
        .catch(() => caches.match('./', { ignoreSearch: true }).then((hit) => hit || Response.error())),
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)),
  );
});
`;
}
