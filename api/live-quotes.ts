import type { IncomingMessage, ServerResponse } from 'node:http';
import { getXmMetaApiBridge } from '../server/xmMetaApiBridge';

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  await getXmMetaApiBridge().handleLiveQuotesRequest(req, res);
}
