import dns from 'node:dns/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import net from 'node:net';

function isPrivateOrDisallowedIp(ip: string): boolean {
  const clean = ip.replace(/^::ffff:/i, '').toLowerCase();
  if (
    clean === '::1' ||
    clean === '::' ||
    clean.startsWith('fe80:') ||
    clean.startsWith('fc') ||
    clean.startsWith('fd')
  ) {
    return true;
  }
  const parts = clean.split('.').map((n) => Number.parseInt(n, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return net.isIP(clean) !== 4;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

async function validatePublicHttpsGatewayUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Format URL WhatsApp Gateway tidak valid.');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('URL WhatsApp Gateway wajib menggunakan protokol HTTPS.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URL WhatsApp Gateway tidak boleh menyertakan kredensial pada URL.');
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
    throw new Error('Host WhatsApp Gateway harus berupa domain publik HTTPS yang valid.');
  }

  const resolved = await dns.lookup(host, { all: true });
  if (!resolved.length || resolved.some((entry) => isPrivateOrDisallowedIp(entry.address))) {
    throw new Error('Alamat tujuan WhatsApp Gateway tidak diizinkan.');
  }

  return parsed;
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

function sendJson(res: ServerResponse, statusCode: number, data: Record<string, unknown>) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

async function readJsonBody(
  req: IncomingMessage & { body?: unknown }
): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const targetPhone = normalizeGatewayTargetPhone(body.targetPhone);
    if (!targetPhone || targetPhone.length < 8 || targetPhone.length > 16) {
      sendJson(res, 400, { ok: false, error: 'Nomor WhatsApp tujuan tidak valid.' });
      return;
    }

    const message = String(body.message ?? '').trim().slice(0, 4096);
    if (!message) {
      sendJson(res, 400, { ok: false, error: 'Isi pesan WhatsApp tidak boleh kosong.' });
      return;
    }

    const rawGatewayUrl = String(
      body.gatewayUrl || process.env.WA_GATEWAY_URL || ''
    ).trim();
    const rawGatewayToken = String(
      body.gatewayToken || process.env.WA_GATEWAY_TOKEN || ''
    ).trim();

    if (!rawGatewayUrl || !rawGatewayToken) {
      sendJson(res, 400, {
        ok: false,
        error: 'URL dan Token WhatsApp Gateway belum diisi.',
      });
      return;
    }

    const safeUrl = await validatePublicHttpsGatewayUrl(rawGatewayUrl);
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
      sendJson(res, 502, {
        ok: false,
        reason,
        error: `WhatsApp Gateway menolak pengiriman: ${reason}`,
      });
      return;
    }

    sendJson(res, 200, {
      ok: true,
      targetPhone,
      message: `Laporan WhatsApp berhasil dikirim langsung ke +${targetPhone}!`,
    });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'Gagal menghubungi WhatsApp Gateway.';
    sendJson(res, 400, { ok: false, error: msg });
  }
}
