import http from 'node:http';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';

function isPrivateOrDisallowedIp(ip: string): boolean {
  const withoutZone = ip.split('%')[0].trim();
  const clean = withoutZone.replace(/^::ffff:/i, '').toLowerCase();
  const ipVersion = net.isIP(clean);

  if (ipVersion === 6) {
    if (
      clean === '::1' ||
      clean === '::' ||
      clean === '0:0:0:0:0:0:0:1' ||
      clean === '0:0:0:0:0:0:0:0' ||
      /^fe[89ab][0-9a-f]:/i.test(clean) ||
      /^f[cd][0-9a-f]{2}:/i.test(clean) ||
      clean.startsWith('ff') ||
      clean.startsWith('2001:db8:') ||
      clean.startsWith('100::')
    ) {
      return true;
    }
    return false;
  }

  if (ipVersion !== 4) {
    return true;
  }

  const parts = clean.split('.').map((n) => Number.parseInt(n, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

async function validatePublicUrl(
  rawUrl: string,
  options?: { allowHttp?: boolean; label?: string }
): Promise<URL> {
  const label = options?.label || 'URL';
  const allowHttp = Boolean(options?.allowHttp);
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error(`Format ${label} tidak valid.`);
  }

  if (parsed.protocol !== 'https:' && !(allowHttp && parsed.protocol === 'http:')) {
    throw new Error(
      allowHttp
        ? `${label} wajib menggunakan protokol HTTP atau HTTPS.`
        : `${label} wajib menggunakan protokol HTTPS.`
    );
  }
  if (parsed.username || parsed.password) {
    throw new Error(`${label} tidak boleh menyertakan kredensial pada URL.`);
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal' ||
    net.isIP(host) !== 0
  ) {
    throw new Error(`Host ${label} harus berupa domain publik yang valid.`);
  }

  const resolved = await dns.lookup(host, { all: true });
  if (!resolved.length || resolved.some((entry) => isPrivateOrDisallowedIp(entry.address))) {
    throw new Error(`Alamat tujuan ${label} tidak diizinkan.`);
  }

  return parsed;
}

function isTargetGoogleUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase();
    return (
      (host === 'docs.google.com' && /\/spreadsheets\/d\/[a-zA-Z0-9-_]+/.test(u.pathname)) ||
      (host === 'script.google.com' && /\/macros\/s\/[a-zA-Z0-9-_]+/.test(u.pathname))
    );
  } catch {
    return false;
  }
}

function extractRedirectFromHtml(html: string, baseUrl: string): string | null {
  const metaMatch = html.match(
    /<meta[^>]+http-equiv=["']?refresh["']?[^>]+content=["'][^"']*url=([^"'\s>]+)/i
  ) || html.match(
    /<meta[^>]+content=["'][^"']*url=([^"'\s>]+)[^>]+http-equiv=["']?refresh["']?/i
  );
  if (metaMatch?.[1]) {
    try {
      return new URL(metaMatch[1].replace(/&amp;/g, '&'), baseUrl).toString();
    } catch {
      // ignore invalid meta refresh
    }
  }

  const googleMatch = html.match(
    /https:\/\/(?:docs\.google\.com\/spreadsheets\/d\/[a-zA-Z0-9-_]+[^\s"'<>]*|script\.google\.com\/macros\/s\/[a-zA-Z0-9-_]+\/(?:exec|dev)[^\s"'<>]*)/i
  );
  if (googleMatch?.[0]) {
    return googleMatch[0].replace(/&amp;/g, '&');
  }

  const jsLocMatch = html.match(
    /(?:window\.)?location(?:\.href)?\s*=\s*["'](https?:\/\/[^"']+)["']/i
  ) || html.match(
    /location\.replace\(\s*["'](https?:\/\/[^"']+)["']\s*\)/i
  );
  if (jsLocMatch?.[1]) {
    return jsLocMatch[1].replace(/&amp;/g, '&');
  }

  return null;
}

function normalizeGatewayTargetPhone(raw: unknown): string {
  let digits = String(raw ?? '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.replace(/^0+/, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('620')) return `62${digits.slice(2).replace(/^0+/, '')}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, mode: 'spreadsheet-appsheet' });
  });

  app.get('/api/wa-gateway/status', (_req, res) => {
    const serverConfigured = Boolean(
      process.env.WA_GATEWAY_URL?.trim() && process.env.WA_GATEWAY_TOKEN?.trim()
    );
    res.json({ ok: true, serverConfigured });
  });

  app.post('/api/resolve-shortlink', async (req, res) => {
    try {
      const rawInput = String((req.body ?? {}).url ?? '').trim();
      if (!rawInput) {
        res.status(400).json({ ok: false, error: 'URL short link tidak boleh kosong.' });
        return;
      }

      const normalizedStart = /^https?:\/\//i.test(rawInput)
        ? rawInput
        : `https://${rawInput}`;
      let currentUrl = normalizedStart;

      for (let hop = 0; hop < 8; hop += 1) {
        const safeUrl = await validatePublicUrl(currentUrl, {
          allowHttp: true,
          label: 'URL short link',
        });

        if (isTargetGoogleUrl(safeUrl.toString())) {
          currentUrl = safeUrl.toString();
          break;
        }

        const upstream = await fetch(safeUrl.toString(), {
          method: 'GET',
          redirect: 'manual',
          headers: {
            'User-Agent':
              'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          },
          signal: AbortSignal.timeout(10000),
        });

        const location = upstream.headers.get('location');
        if (
          upstream.status >= 300 &&
          upstream.status < 400 &&
          location
        ) {
          await upstream.body?.cancel().catch(() => {});
          const nextUrl = new URL(location, safeUrl).toString();
          currentUrl = nextUrl;
          if (isTargetGoogleUrl(nextUrl)) {
            break;
          }
          continue;
        }

        const contentType = upstream.headers.get('content-type') || '';
        if (upstream.ok && contentType.toLowerCase().includes('text/html')) {
          const html = (await upstream.text()).slice(0, 131072);
          const extracted = extractRedirectFromHtml(html, safeUrl.toString());
          if (extracted && extracted !== currentUrl) {
            currentUrl = extracted;
            if (isTargetGoogleUrl(extracted)) {
              break;
            }
            continue;
          }
        } else {
          await upstream.body?.cancel().catch(() => {});
        }
        break;
      }

      // Validasi URL akhir agar aman
      await validatePublicUrl(currentUrl, {
        allowHttp: true,
        label: 'URL tujuan',
      });

      const sheetMatch = currentUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
      res.json({
        ok: true,
        originalUrl: normalizedStart,
        resolvedUrl: currentUrl,
        spreadsheetId: sheetMatch?.[1] || null,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal mengurai short link tujuan.';
      res.status(400).json({ ok: false, error: msg });
    }
  });

  app.post('/api/wa-gateway', async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const targetPhone = normalizeGatewayTargetPhone(body.targetPhone);
      if (!targetPhone || targetPhone.length < 8 || targetPhone.length > 16) {
        res.status(400).json({ ok: false, error: 'Nomor WhatsApp tujuan tidak valid.' });
        return;
      }

      const message = String(body.message ?? '').trim().slice(0, 4096);
      if (!message) {
        res.status(400).json({ ok: false, error: 'Isi pesan WhatsApp tidak boleh kosong.' });
        return;
      }

      const rawGatewayUrl = String(
        body.gatewayUrl || process.env.WA_GATEWAY_URL || ''
      ).trim();
      const rawGatewayToken = String(
        body.gatewayToken || process.env.WA_GATEWAY_TOKEN || ''
      ).trim();

      if (!rawGatewayUrl || !rawGatewayToken) {
        res.status(400).json({
          ok: false,
          error: 'URL dan Token WhatsApp Gateway belum diisi.',
        });
        return;
      }

      const safeUrl = await validatePublicUrl(rawGatewayUrl, {
        allowHttp: false,
        label: 'URL WhatsApp Gateway',
      });
      const hostLower = safeUrl.hostname.toLowerCase();
      const isFonnte = hostLower === 'fonnte.com' || hostLower.endsWith('.fonnte.com');
      const isWablas = hostLower === 'wablas.com' || hostLower.endsWith('.wablas.com');
      const fileUrl =
        typeof body.fileUrl === 'string' && body.fileUrl.trim().startsWith('https://')
          ? body.fileUrl.trim()
          : '';

      const headers: Record<string, string> = {
        Authorization: rawGatewayToken,
      };

      let fetchBody: string;
      if (isFonnte) {
        const params = new URLSearchParams();
        params.set('target', targetPhone);
        params.set('countryCode', '62');
        params.set('message', message);
        headers['Content-Type'] = 'application/x-www-form-urlencoded';
        fetchBody = params.toString();
      } else if (isWablas) {
        const params = new URLSearchParams();
        params.set('phone', targetPhone);
        params.set('message', message);
        if (fileUrl) {
          params.set('url', fileUrl);
        }
        headers['Content-Type'] = 'application/x-www-form-urlencoded';
        fetchBody = params.toString();
      } else {
        headers['Content-Type'] = 'application/json';
        fetchBody = JSON.stringify({
          target: targetPhone,
          phone: targetPhone,
          message,
          fileUrl: fileUrl || undefined,
        });
      }

      const gwRes = await fetch(safeUrl.toString(), {
        method: 'POST',
        headers,
        body: fetchBody,
        signal: AbortSignal.timeout(15000),
      });

      const gwText = await gwRes.text();
      let gwJson: Record<string, unknown> | null = null;
      try {
        gwJson = JSON.parse(gwText) as Record<string, unknown>;
      } catch {
        gwJson = null;
      }

      const rejected =
        !gwRes.ok ||
        Boolean(
          gwJson &&
            (gwJson.status === false ||
              gwJson.ok === false ||
              gwJson.success === false)
        );

      if (rejected) {
        const reason = String(
          gwJson?.reason ||
            gwJson?.message ||
            gwJson?.error ||
            gwJson?.detail ||
            `HTTP ${gwRes.status}`
        );
        res.status(502).json({
          ok: false,
          reason,
          error: `WhatsApp Gateway menolak pengiriman: ${reason}`,
        });
        return;
      }

      res.json({
        ok: true,
        targetPhone,
        message: `Laporan WhatsApp berhasil dikirim langsung ke +${targetPhone}!`,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal menghubungi WhatsApp Gateway.';
      res.status(400).json({ ok: false, error: msg });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (isProd && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: !hmrDisabled,
      },
      appType: 'spa',
    });

    app.use(vite.middlewares);
  }

  const getCliFlagValue = (flag: string): string | undefined => {
    const idx = process.argv.indexOf(flag);
    if (idx !== -1 && idx + 1 < process.argv.length) {
      return process.argv[idx + 1];
    }
    const prefix = `${flag}=`;
    const match = process.argv.find((arg) => arg.startsWith(prefix));
    return match ? match.slice(prefix.length) : undefined;
  };

  const cliPort = Number(getCliFlagValue('--port'));
  const envPort = Number(process.env.PORT);
  const port =
    (Number.isFinite(cliPort) && cliPort > 0 ? cliPort : 0) ||
    (Number.isFinite(envPort) && envPort > 0 ? envPort : 0) ||
    (process.env.K_SERVICE ? 3000 : 8520);
  const host = getCliFlagValue('--host') || process.env.HOST || '0.0.0.0';

  httpServer.listen(port, host, () => {
    console.log(`Server running on http://${host}:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});

