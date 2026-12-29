import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { getXmMetaApiBridge } from './server/xmMetaApiBridge';

const PROJECT_DIR = path.dirname(fileURLToPath(import.meta.url));
const STATE_DIR = path.join(PROJECT_DIR, 'data');
const STATE_FILE = path.join(STATE_DIR, 'workspace-state.json');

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

function liveMarketQuotesPlugin(): Plugin {
  const xmBridge = getXmMetaApiBridge(PROJECT_DIR);

  return {
    name: 'xm-live-market-quotes',
    configureServer(server) {
      server.middlewares.use('/api/xm-status', async (req, res) => {
        await xmBridge.handleStatusRequest(req, res);
      });

      server.middlewares.use('/api/xm-stream', async (req, res) => {
        await xmBridge.handleSseStreamRequest(req, res);
      });

      server.middlewares.use('/api/live-quotes', async (req, res) => {
        await xmBridge.handleLiveQuotesRequest(req, res);
      });

      server.middlewares.use('/api/live-candles', async (req, res) => {
        await xmBridge.handleLiveCandlesRequest(req, res);
      });

      // Read-only backend financial diagnostics endpoint (/api/account-summary)
      server.middlewares.use('/api/account-summary', (req, res) => {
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
          const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8')) as Record<
            string,
            unknown
          >;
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
              (p) => !p.accountId || String(p.accountId) === id
            ).length;
            const transactionsCount = rawTransactions.filter(
              (t) =>
                String(t.accountId ?? '').replace(/^#/, '') === id ||
                String(t.method ?? '').includes(`#${id}`)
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
            })
          );
        } catch {
          res.statusCode = 500;
          res.end(JSON.stringify({ ok: false }));
        }
      });

      // Local JSON file state persistence (/data/workspace-state.json) — strictly allowlisted non-credential workspace state
      server.middlewares.use('/api/workspace-state', (req, res) => {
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
            const fileUpdatedAt =
              typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0;
            const effectiveUpdatedAt =
              fileUpdatedAt > 1
                ? Math.max(fileUpdatedAt, Math.floor(stat.mtimeMs))
                : fileUpdatedAt;
            res.end(
              JSON.stringify({
                exists: true,
                state: parsed,
                effectiveUpdatedAt,
              })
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
          req.on('data', (chunk: Buffer | string) => {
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
                typeof incoming.version === 'number' && incoming.version >= 1
                  ? incoming.version
                  : 2;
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
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), liveMarketQuotesPlugin()],
  server: {
    port: 5188,
    strictPort: true,
    host: '127.0.0.1',
    watch: {
      ignored: ['**/data/workspace-state.json*', '**/.env.local'],
    },
  },
});
