import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { getXmMetaApiBridge } from './xmMetaApiBridge';

const PROJECT_DIR = process.cwd();
const DIST_DIR = path.join(PROJECT_DIR, 'dist');
const STATE_DIR = path.join(PROJECT_DIR, 'data');
const STATE_FILE = path.join(STATE_DIR, 'workspace-state.json');
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT) || 5188;
const BOOTED_AT = new Date().toISOString();

let cachedIndexMtimeMs = -1;
let cachedBuildHash = 'dev';

function resolveBuildHash(): string {
  try {
    const indexHtml = path.join(DIST_DIR, 'index.html');
    if (!fs.existsSync(indexHtml)) return cachedBuildHash;
    const stat = fs.statSync(indexHtml);
    if (stat.mtimeMs !== cachedIndexMtimeMs) {
      const content = fs.readFileSync(indexHtml);
      cachedBuildHash = crypto.createHash('sha256').update(content).digest('hex').slice(0, 12);
      cachedIndexMtimeMs = stat.mtimeMs;
    }
    return cachedBuildHash;
  } catch {
    return cachedBuildHash;
  }
}

function setNoCacheHeaders(res: http.ServerResponse): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
}

const ALLOWED_STATE_KEYS = [
  'version',
  'updatedAt',
  'selectedSymbol',
  'selectedAccountId',
  'masked',
  'hasSeenMarketsTour',
  'accountCounter',
  'accounts',
  'allPositions',
  'allPendingOrders',
  'closedPositions',
  'priceAlerts',
  'favorites',
  'transactions',
  'notifications',
  'copiedStrategies',
  'joinedCompetitions',
  'remindedCompetitionIds',
  'entryPrices',
  'positionScales',
  'positionMargins',
] as const;

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.cur': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const xmBridge = getXmMetaApiBridge(PROJECT_DIR);

function handleAccountSummary(req: http.IncomingMessage, res: http.ServerResponse): void {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.end(JSON.stringify({ ok: false }));
    return;
  }
  try {
    if (!fs.existsSync(STATE_FILE)) {
      res.end(JSON.stringify({ ok: true, exists: false, accounts: [] }));
      return;
    }
    const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8')) as Record<string, unknown>;
    const rawAccounts = Array.isArray(parsed.accounts)
      ? (parsed.accounts as Record<string, unknown>[])
      : [];
    const rawPositions = Array.isArray(parsed.allPositions)
      ? (parsed.allPositions as Record<string, unknown>[])
      : [];
    const rawTransactions = Array.isArray(parsed.transactions)
      ? (parsed.transactions as Record<string, unknown>[])
      : [];

    const accounts = rawAccounts.map((acc) => {
      const id = String(acc.id ?? '');
      const openPositionsCount = rawPositions.filter(
        (p) => !p.accountId || String(p.accountId) === id,
      ).length;
      const transactionsCount = rawTransactions.filter(
        (t) =>
          String(t.accountId ?? '').replace(/^#/, '') === id ||
          String(t.method ?? '').includes(`#${id}`),
      ).length;
      return {
        id,
        accountType: acc.accountType,
        platform: acc.platform,
        currency: acc.currency,
        equity: `${String(acc.equityInt ?? '$0')}${String(acc.equityDec ?? '.00')}`,
        unrealizedPnl: acc.unrealizedPnl ?? '$0.00',
        balance: acc.balance ?? '$0.00',
        margin: acc.margin ?? '$0.00',
        freeMargin: acc.freeMargin ?? '$0.00',
        marginLevel: acc.marginLevel ?? '-',
        credit: acc.credit ?? '$0.00',
        leverage: acc.leverage ?? '1000:1',
        openPositionsCount,
        transactionsCount,
      };
    });

    res.end(
      JSON.stringify({
        ok: true,
        exists: true,
        selectedAccountId: parsed.selectedAccountId,
        updatedAt: parsed.updatedAt,
        accounts,
      }),
    );
  } catch {
    res.statusCode = 500;
    res.end(JSON.stringify({ ok: false }));
  }
}

function handleWorkspaceState(req: http.IncomingMessage, res: http.ServerResponse): void {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    try {
      if (!fs.existsSync(STATE_FILE)) {
        res.end(JSON.stringify({ exists: false, state: null }));
        return;
      }
      const stat = fs.statSync(STATE_FILE);
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const fileUpdatedAt = typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0;
      const effectiveUpdatedAt =
        fileUpdatedAt > 1 ? Math.max(fileUpdatedAt, Math.floor(stat.mtimeMs)) : fileUpdatedAt;
      res.end(
        JSON.stringify({
          exists: true,
          state: parsed,
          effectiveUpdatedAt,
        }),
      );
    } catch {
      res.statusCode = 500;
      res.end(JSON.stringify({ exists: false, state: null }));
    }
    return;
  }

  if (req.method === 'POST') {
    let body = '';
    let aborted = false;
    req.on('data', (chunk: Buffer) => {
      if (aborted) return;
      body += chunk.toString();
      if (body.length > 512_000) {
        aborted = true;
        res.statusCode = 413;
        res.end(JSON.stringify({ ok: false, error: 'Payload too large' }));
      }
    });
    req.on('end', () => {
      if (aborted) return;
      try {
        const incoming = JSON.parse(body || '{}') as Record<string, unknown>;
        const sanitized: Record<string, unknown> = {};
        for (const key of ALLOWED_STATE_KEYS) {
          if (key in incoming) {
            sanitized[key] = incoming[key];
          }
        }
        sanitized.version =
          typeof incoming.version === 'number' && incoming.version >= 1 ? incoming.version : 2;
        sanitized.updatedAt =
          typeof incoming.updatedAt === 'number' ? incoming.updatedAt : Date.now();

        fs.mkdirSync(STATE_DIR, { recursive: true });
        const tmpFile = `${STATE_FILE}.tmp`;
        fs.writeFileSync(tmpFile, `${JSON.stringify(sanitized, null, 2)}\n`, 'utf-8');
        fs.renameSync(tmpFile, STATE_FILE);
        res.end(JSON.stringify({ ok: true, updatedAt: sanitized.updatedAt }));
      } catch {
        res.statusCode = 400;
        res.end(JSON.stringify({ ok: false }));
      }
    });
    return;
  }

  res.statusCode = 405;
  res.end(JSON.stringify({ ok: false }));
}

function serveStaticOrSpa(
  req: http.IncomingMessage,
  pathname: string,
  res: http.ServerResponse,
): void {
  const isHead = req.method === 'HEAD';
  const safeRel = path.normalize(decodeURIComponent(pathname)).replace(/^(\.\.(\/|\\|$))+/, '');
  const candidate = path.join(DIST_DIR, safeRel);

  if (
    candidate.startsWith(DIST_DIR) &&
    fs.existsSync(candidate) &&
    fs.statSync(candidate).isFile()
  ) {
    const stat = fs.statSync(candidate);
    const ext = path.extname(candidate).toLowerCase();
    const relClean = safeRel.replace(/^[/\\]+/, '').replace(/\\/g, '/');
    res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
    res.setHeader('Content-Length', stat.size);
    if (
      ext === '.html' ||
      relClean === 'index.html' ||
      relClean.startsWith('charting_library/')
    ) {
      setNoCacheHeaders(res);
    } else if (relClean.startsWith('assets/')) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } else {
      res.setHeader('Cache-Control', 'no-cache');
    }
    if (isHead) {
      res.end();
      return;
    }
    fs.createReadStream(candidate).pipe(res);
    return;
  }

  const indexHtml = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(indexHtml)) {
    const stat = fs.statSync(indexHtml);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Length', stat.size);
    setNoCacheHeaders(res);
    if (isHead) {
      res.end();
      return;
    }
    fs.createReadStream(indexHtml).pipe(res);
    return;
  }

  res.statusCode = 404;
  res.end(isHead ? undefined : 'Not Found');
}

const server = http.createServer(async (req, res) => {
  try {
    const parsed = new URL(req.url ?? '/', `http://${HOST}:${PORT}`);
    const pathname = parsed.pathname;

    if (pathname === '/api/build-version') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      setNoCacheHeaders(res);
      res.end(
        JSON.stringify({
          ok: true,
          buildHash: resolveBuildHash(),
          bootedAt: BOOTED_AT,
        }),
      );
      return;
    }
    if (pathname === '/api/xm-status') {
      await xmBridge.handleStatusRequest(req, res);
      return;
    }
    if (pathname === '/api/xm-stream') {
      await xmBridge.handleSseStreamRequest(req, res);
      return;
    }
    if (pathname === '/api/live-quotes') {
      await xmBridge.handleLiveQuotesRequest(req, res);
      return;
    }
    if (pathname === '/api/live-candles') {
      await xmBridge.handleLiveCandlesRequest(req, res);
      return;
    }
    if (pathname === '/api/account-summary') {
      handleAccountSummary(req, res);
      return;
    }
    if (pathname === '/api/workspace-state') {
      handleWorkspaceState(req, res);
      return;
    }
    if (pathname.startsWith('/api/')) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ ok: false, error: 'Not Found' }));
      return;
    }

    serveStaticOrSpa(req, pathname, res);
  } catch {
    if (!res.headersSent) {
      res.statusCode = 500;
      res.end('Internal Server Error');
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[xm-prod] listening on http://${HOST}:${PORT}`);
});
