import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { fetchLiveWebSearch, isSafePublicProxyUrl } from './src/core/webSearch';
import {
  DESKTOP_CHROME_USER_AGENT,
  IPHONE_SAFARI_USER_AGENT,
} from './src/core/browserUtils';

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectMobileFrameBridge(html: string, finalUrl: string): string {
  const safeBase = escapeHtmlAttr(finalUrl);
  const bridge = `
<base href="${safeBase}" />
<style id="__sim_scrollbar_reset">
  html, body, * {
    scrollbar-width: none !important;
    -ms-overflow-style: none !important;
  }
  ::-webkit-scrollbar {
    width: 0 !important;
    height: 0 !important;
    display: none !important;
    background: transparent !important;
  }
</style>
<script>
  (function () {
    document.addEventListener('click', function (e) {
      var target = e.target;
      while (target && target.tagName !== 'A') {
        target = target.parentElement;
      }
      if (!target || !target.getAttribute) return;
      var href = target.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('javascript:')) return;
      try {
        var resolved = new URL(href, ${JSON.stringify(finalUrl)}).toString();
        if (resolved.startsWith('http://') || resolved.startsWith('https://')) {
          e.preventDefault();
          window.parent.postMessage({ type: 'sim-frame-navigate', url: resolved }, '*');
        }
      } catch (_) {}
    }, true);
  })();
</script>`;

  let stripped = html.replace(/<base\b[^>]*>/gi, '');
  if (/<head[^>]*>/i.test(stripped)) {
    return stripped.replace(/<head[^>]*>/i, (match) => `${match}${bridge}`);
  }
  return `${bridge}${stripped}`;
}

function browserPreviewApiPlugin(): Plugin {
  return {
    name: 'mobile-browser-preview-api',
    configureServer(server) {
      server.middlewares.use('/api/web-search', async (req, res) => {
        try {
          const reqUrl = new URL(req.url || '/', 'http://localhost');
          const query = reqUrl.searchParams.get('q') || '';
          const payload = await fetchLiveWebSearch(query);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(payload));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Search failed',
              results: [],
              images: [],
            })
          );
        }
      });

      server.middlewares.use('/api/frame-proxy', async (req, res) => {
        const reqUrl = new URL(req.url || '/', 'http://localhost');
        const targetUrl = (reqUrl.searchParams.get('url') || '').trim();
        const uaMode = reqUrl.searchParams.get('ua') === 'desktop' ? 'desktop' : 'iphone';
        const userAgent =
          uaMode === 'desktop' ? DESKTOP_CHROME_USER_AGENT : IPHONE_SAFARI_USER_AGENT;

        if (!isSafePublicProxyUrl(targetUrl)) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(
            '<!doctype html><html><body style="margin:0;padding:28px;background:#07080c;color:#e4e4e7;font-family:sans-serif"><h3>Invalid or Restricted URL</h3><p>Only public http/https websites can be loaded here.</p></body></html>'
          );
          return;
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8500);

        try {
          const upstream = await fetch(targetUrl, {
            redirect: 'follow',
            signal: controller.signal,
            headers: {
              'User-Agent': userAgent,
              Accept:
                'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
              'Accept-Language': 'en-US,en;q=0.9',
            },
          });

          const finalUrl = upstream.url || targetUrl;
          if (!isSafePublicProxyUrl(finalUrl)) {
            res.statusCode = 403;
            res.end('Blocked redirect target.');
            return;
          }

          const contentType =
            upstream.headers.get('content-type') || 'text/html; charset=utf-8';
          if (
            contentType.includes('text/html') ||
            contentType.includes('application/xhtml')
          ) {
            const rawHtml = await upstream.text();
            const patchedHtml = injectMobileFrameBridge(rawHtml, finalUrl);
            res.statusCode = upstream.status;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.end(patchedHtml);
          } else {
            const buf = Buffer.from(await upstream.arrayBuffer());
            res.statusCode = upstream.status;
            res.setHeader('Content-Type', contentType);
            res.end(buf);
          }
        } catch (err) {
          const safeTarget = escapeHtmlAttr(targetUrl);
          const msg = escapeHtmlAttr(
            err instanceof Error ? err.message : 'Connection failed'
          );
          res.statusCode = 502;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(
            `<!doctype html><html><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#07080c;color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,sans-serif;text-align:center"><div><h3 style="margin:0 0 8px;font-size:16px">Unable to reach site in preview</h3><p style="margin:0 0 12px;font-size:12px;color:#a1a1aa">${safeTarget}<br/>${msg}</p></div></body></html>`
          );
        } finally {
          clearTimeout(timer);
        }
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      browserPreviewApiPlugin(),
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
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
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
