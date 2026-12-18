import 'dotenv/config';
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

  let resolved: Array<{ address: string }>;
  try {
    resolved = await dns.lookup(host, { all: true });
  } catch {
    throw new Error(`Domain ${label} (${host}) tidak dapat dijangkau atau tidak ditemukan.`);
  }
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
      (host === 'drive.google.com' &&
        (/\/file\/d\/[a-zA-Z0-9-_]+/.test(u.pathname) || u.searchParams.has('id'))) ||
      (host === 'script.google.com' &&
        (/\/macros\/s\/[a-zA-Z0-9-_]+/.test(u.pathname) ||
          /\/a\/macros\/[^/]+\/s\/[a-zA-Z0-9-_]+/.test(u.pathname))) ||
      host === 'script.googleusercontent.com'
    );
  } catch {
    return false;
  }
}

function extractRedirectFromHtml(html: string, baseUrl: string): string | null {
  const metaMatch =
    html.match(
      /<meta[^>]+http-equiv=["']?refresh["']?[^>]+content=["'][^"']*url=([^"'\s>]+)/i
    ) ||
    html.match(
      /<meta[^>]+content=["'][^"']*url=([^"'\s>]+)[^>]+http-equiv=["']?refresh["']?/i
    );
  if (metaMatch?.[1]) {
    try {
      return new URL(metaMatch[1].replace(/&amp;/g, '&'), baseUrl).toString();
    } catch {
      // ignore invalid meta refresh
    }
  }

  const googleRegex =
    /https:\/\/(?:docs\.google\.com\/spreadsheets\/d\/[a-zA-Z0-9-_]+[^\s"'<>\\]*|drive\.google\.com\/(?:file\/d\/[a-zA-Z0-9-_]+|open\?[^\s"'<>\\]*id=[a-zA-Z0-9-_]+)[^\s"'<>\\]*|script\.google\.com\/(?:a\/macros\/[^/]+\/)?macros\/s\/[a-zA-Z0-9-_]+[^\s"'<>\\]*|script\.google\.com\/a\/macros\/[^/]+\/s\/[a-zA-Z0-9-_]+[^\s"'<>\\]*|script\.googleusercontent\.com\/[^\s"'<>\\]*)/i;

  const googleMatch = html.match(googleRegex);
  if (googleMatch?.[0]) {
    return googleMatch[0].replace(/&amp;/g, '&');
  }

  // Handle JSON-escaped slashes (https:\/\/docs.google.com\/...) or URL-encoded targets
  const unescaped = html.replace(/\\\//g, '/').replace(/\\u002F/gi, '/');
  const escapedMatch = unescaped.match(googleRegex);
  if (escapedMatch?.[0]) {
    return escapedMatch[0].replace(/&amp;/g, '&');
  }

  const encodedGoogleMatch = html.match(
    /https%3A%2F%2F(?:docs\.google\.com|script\.google\.com|drive\.google\.com)%2F[^\s"'<>]+/i
  );
  if (encodedGoogleMatch?.[0]) {
    try {
      const decoded = decodeURIComponent(encodedGoogleMatch[0]);
      if (isTargetGoogleUrl(decoded)) {
        return decoded;
      }
    } catch {
      // ignore malformed URI sequence
    }
  }

  const canonicalOrOgMatch =
    html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["'](https?:\/\/[^"']+)["']/i) ||
    html.match(/<meta[^>]+property=["']og:url["'][^>]+content=["'](https?:\/\/[^"']+)["']/i);
  if (canonicalOrOgMatch?.[1] && isTargetGoogleUrl(canonicalOrOgMatch[1])) {
    return canonicalOrOgMatch[1].replace(/&amp;/g, '&');
  }

  const jsLocMatch =
    html.match(/(?:window\.)?location(?:\.href)?\s*=\s*["'](https?:\/\/[^"']+)["']/i) ||
    html.match(/location\.(?:replace|assign)\(\s*["'](https?:\/\/[^"']+)["']\s*\)/i);
  if (jsLocMatch?.[1]) {
    return jsLocMatch[1].replace(/&amp;/g, '&');
  }

  return null;
}

async function fetchShortlinkHop(url: string): Promise<Response> {
  const attempts: Array<{ method: 'GET' | 'HEAD'; headers: Record<string, string> }> = [
    {
      method: 'GET',
      headers: {
        'User-Agent': 'curl/8.7.1',
        Accept: '*/*',
      },
    },
    {
      method: 'GET',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
      },
    },
    {
      method: 'HEAD',
      headers: {
        'User-Agent': 'curl/8.7.1',
        Accept: '*/*',
      },
    },
  ];

  let lastResponse: Response | null = null;
  for (let i = 0; i < attempts.length; i += 1) {
    const attempt = attempts[i];
    const res = await fetch(url, {
      method: attempt.method,
      redirect: 'manual',
      headers: attempt.headers,
      signal: AbortSignal.timeout(10000),
    });
    const isBlockedOrChallenge =
      res.status === 403 || res.status === 405 || res.status === 429 || res.status === 503;
    if (!isBlockedOrChallenge || i === attempts.length - 1) {
      return res;
    }
    await res.body?.cancel().catch(() => {});
    lastResponse = res;
  }
  return lastResponse!;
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
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));

  const rawBasePath = (process.env.APP_BASE_PATH || '/mast3r').trim();
  const appBasePath =
    rawBasePath && rawBasePath !== '/'
      ? `/${rawBasePath.replace(/^\/+|\/+$/g, '')}`
      : '';

  if (appBasePath) {
    app.use((req, res, next) => {
      const qIdx = req.url.indexOf('?');
      const pathOnly = qIdx === -1 ? req.url : req.url.slice(0, qIdx);
      const queryPart = qIdx === -1 ? '' : req.url.slice(qIdx);

      if (pathOnly === appBasePath) {
        if (req.method === 'GET' || req.method === 'HEAD') {
          res.redirect(301, `${appBasePath}/${queryPart}`);
          return;
        }
        req.url = `/${queryPart}`;
      } else if (pathOnly.startsWith(`${appBasePath}/`)) {
        const strippedPath = pathOnly.slice(appBasePath.length) || '/';
        req.url = `${strippedPath}${queryPart}`;
      }
      next();
    });
  }

  const CONFIG_FILE_PATH = path.resolve(process.cwd(), 'mast3r-server-config.json');

  function readServerConfig(): Record<string, unknown> {
    try {
      if (fs.existsSync(CONFIG_FILE_PATH)) {
        const raw = fs.readFileSync(CONFIG_FILE_PATH, 'utf-8');
        return JSON.parse(raw) as Record<string, unknown>;
      }
    } catch {}
    return {};
  }

  function writeServerConfig(cfg: Record<string, unknown>): void {
    try {
      fs.writeFileSync(CONFIG_FILE_PATH, JSON.stringify(cfg, null, 2), 'utf-8');
    } catch {}
  }

  app.get('/api/server-config', (_req, res) => {
    const fileCfg = readServerConfig();
    res.json({
      ok: true,
      config: {
        spreadsheetId:
          fileCfg.spreadsheetId ||
          process.env.SPREADSHEET_ID ||
          '1xpsU04z91VYnOVeHaB5Ap6Nkgp5gwMzuaWDRK-NEeKI',
        spreadsheetTitle:
          fileCfg.spreadsheetTitle ||
          process.env.SPREADSHEET_TITLE ||
          'database-spreadsheet-mast3r-2026-11-30',
        spreadsheetShortUrl: fileCfg.spreadsheetShortUrl || 'https://s.id/db-mast3r',
        appsScriptUrl:
          fileCfg.appsScriptUrl ||
          process.env.APPS_SCRIPT_URL ||
          'https://script.google.com/macros/s/AKfycbzluIDq6vX9OEPGHW4Ub5alemtZXNCB6-yr8KErI4dEuDkYzi6RZyQzCTq1ZiLVGDnpYg/exec',
        appsScriptShortUrl: fileCfg.appsScriptShortUrl || 'https://s.id/gs-mast3r',
        waGatewayProvider: fileCfg.waGatewayProvider || 'fonnte',
        waGatewayUrl:
          fileCfg.waGatewayUrl ||
          process.env.WA_GATEWAY_URL ||
          'https://api.fonnte.com/send',
        waGatewayToken:
          fileCfg.waGatewayToken ||
          process.env.WA_GATEWAY_TOKEN ||
          'vVZYo3G7U9T6EEX6rnUL',
        schoolName: fileCfg.schoolName || process.env.SCHOOL_NAME || '',
        schoolSubtitle: fileCfg.schoolSubtitle || process.env.SCHOOL_SUBTITLE || '',
      },
    });
  });

  app.post('/api/server-config', (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const current = readServerConfig();
      const updated = {
        ...current,
        ...body,
        updatedAt: new Date().toISOString(),
      };
      writeServerConfig(updated);
      res.json({ ok: true, config: updated });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal menyimpan konfigurasi server.',
      });
    }
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      mode: 'spreadsheet-appsheet',
      basePath: appBasePath || '/',
    });
  });

  app.get('/api/db-status', async (req, res) => {
    const fileCfg = readServerConfig();
    const rawScriptUrl = String(
      req.query.appsScriptUrl ?? fileCfg.appsScriptUrl ?? process.env.APPS_SCRIPT_URL ?? ''
    ).trim();
    const rawSheetId = String(
      req.query.spreadsheetId ?? fileCfg.spreadsheetId ?? process.env.SPREADSHEET_ID ?? ''
    ).trim();

    if (!rawScriptUrl && !rawSheetId) {
      res.json({ ok: true, configured: false, online: false });
      return;
    }

    try {
      if (rawScriptUrl) {
        const safeScriptUrl = await validatePublicUrl(rawScriptUrl, {
          allowHttp: false,
          label: 'URL Apps Script',
        });
        const host = safeScriptUrl.hostname.toLowerCase();
        if (host !== 'script.google.com' && host !== 'script.googleusercontent.com') {
          res.json({ ok: true, configured: true, online: false });
          return;
        }
        const pingUrl = new URL(safeScriptUrl.toString());
        pingUrl.searchParams.set('action', 'ping');
        if (/^[a-zA-Z0-9-_]{10,}$/.test(rawSheetId)) {
          pingUrl.searchParams.set('spreadsheetId', rawSheetId);
        }
        const pingRes = await fetch(pingUrl.toString(), {
          method: 'GET',
          signal: AbortSignal.timeout(8000),
        });
        if (!pingRes.ok) {
          res.json({ ok: true, configured: true, online: false });
          return;
        }
        const contentType = pingRes.headers.get('content-type') || '';
        if (contentType.toLowerCase().includes('json')) {
          const data = (await pingRes.json()) as { ok?: boolean };
          res.json({ ok: true, configured: true, online: data.ok !== false });
          return;
        }
        res.json({ ok: true, configured: true, online: true });
        return;
      }

      if (/^[a-zA-Z0-9-_]{10,}$/.test(rawSheetId)) {
        const gvizUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
          rawSheetId
        )}/gviz/tq?tqx=out:json&tq=SELECT%20A%20LIMIT%201`;
        const gvizRes = await fetch(gvizUrl, {
          method: 'GET',
          signal: AbortSignal.timeout(8000),
        });
        res.json({ ok: true, configured: true, online: gvizRes.ok });
        return;
      }

      res.json({ ok: true, configured: false, online: false });
    } catch {
      res.json({ ok: true, configured: true, online: false });
    }
  });

  app.get('/api/wa-gateway/status', (_req, res) => {
    const fileCfg = readServerConfig();
    const serverToken = String(
      fileCfg.waGatewayToken ?? process.env.WA_GATEWAY_TOKEN ?? 'vVZYo3G7U9T6EEX6rnUL'
    ).trim();
    const serverUrl = String(
      fileCfg.waGatewayUrl ?? process.env.WA_GATEWAY_URL ?? 'https://api.fonnte.com/send'
    ).trim();
    const serverConfigured = Boolean(serverToken && serverUrl);
    res.json({ ok: true, serverConfigured, provider: 'fonnte' });
  });

  const handleResolveShortlinkRequest = async (req: express.Request, res: express.Response) => {
    try {
      const rawInput = String(
        (req.body as Record<string, unknown> | undefined)?.url ?? req.query.url ?? ''
      )
        .trim()
        .replace(/^[<"']+|[>"']+$/g, '');
      if (!rawInput) {
        res.status(400).json({ ok: false, error: 'URL short link tidak boleh kosong.' });
        return;
      }

      const normalizedStart = /^https?:\/\//i.test(rawInput)
        ? rawInput
        : `https://${rawInput}`;

      if (/s\.id\/db-mast3r/i.test(normalizedStart)) {
        res.json({
          ok: true,
          originalUrl: normalizedStart,
          resolvedUrl:
            'https://docs.google.com/spreadsheets/d/1xpsU04z91VYnOVeHaB5Ap6Nkgp5gwMzuaWDRK-NEeKI/edit?usp=sharing',
          spreadsheetId: '1xpsU04z91VYnOVeHaB5Ap6Nkgp5gwMzuaWDRK-NEeKI',
        });
        return;
      }

      if (/s\.id\/gs-mast3r/i.test(normalizedStart)) {
        res.json({
          ok: true,
          originalUrl: normalizedStart,
          resolvedUrl:
            'https://script.google.com/macros/s/AKfycbzluIDq6vX9OEPGHW4Ub5alemtZXNCB6-yr8KErI4dEuDkYzi6RZyQzCTq1ZiLVGDnpYg/exec',
          spreadsheetId: null,
        });
        return;
      }
      let currentUrl = normalizedStart;

      for (let hop = 0; hop < 10; hop += 1) {
        const safeUrl = await validatePublicUrl(currentUrl, {
          allowHttp: true,
          label: 'URL short link',
        });

        if (isTargetGoogleUrl(safeUrl.toString())) {
          currentUrl = safeUrl.toString();
          break;
        }

        const upstream = await fetchShortlinkHop(safeUrl.toString());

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
        if (contentType.toLowerCase().includes('text/html') || upstream.ok) {
          const html = (await upstream.text()).slice(0, 524288);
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

        if (upstream.status >= 400) {
          throw new Error(
            `Short link mengembalikan status HTTP ${upstream.status}. Pastikan short link publik dan masih aktif.`
          );
        }
        break;
      }

      // Validasi URL akhir agar aman
      await validatePublicUrl(currentUrl, {
        allowHttp: true,
        label: 'URL tujuan',
      });

      const sheetMatch =
        currentUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/) ||
        currentUrl.match(/\/file\/d\/([a-zA-Z0-9-_]+)/) ||
        currentUrl.match(/[?&]id=([a-zA-Z0-9-_]{15,})/);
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
  };

  app.post('/api/resolve-shortlink', handleResolveShortlinkRequest);
  app.get('/api/resolve-shortlink', handleResolveShortlinkRequest);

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

      const fileCfg = readServerConfig();
      const rawGatewayUrl = String(
        body.gatewayUrl ||
          fileCfg.waGatewayUrl ||
          process.env.WA_GATEWAY_URL ||
          'https://api.fonnte.com/send'
      ).trim();
      const rawGatewayToken = String(
        body.gatewayToken ||
          fileCfg.waGatewayToken ||
          process.env.WA_GATEWAY_TOKEN ||
          'vVZYo3G7U9T6EEX6rnUL'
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

