import type { IncomingMessage, ServerResponse } from 'node:http';

export default function handler(_req: IncomingMessage, res: ServerResponse) {
  const serverConfigured = Boolean(
    process.env.WA_GATEWAY_URL?.trim() && process.env.WA_GATEWAY_TOKEN?.trim()
  );
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ ok: true, serverConfigured }));
}
