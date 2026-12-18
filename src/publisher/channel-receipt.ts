import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import lockfile from 'proper-lockfile';
import { assertRealPathWithinRoot, ensureChildDirectory, sha256Hex } from '../speech/foundation.js';
import type { JobChannel } from '../jobs/job-bus.js';

export type DeliveryState = 'preparing' | 'unknown' | 'rejected' | 'draft_unverified' | 'draft_saved' | 'notified' | 'published';

export interface ChannelReceipt {
  id: string;
  channel: 'wechat-draft' | 'telegram' | JobChannel;
  environment: 'platform' | 'local-test';
  recipient: string;
  title: string;
  source: string;
  sourceHash: string;
  parentReceipt?: string;
  state: DeliveryState;
  step: string;
  attempts: number;
  updatedAt: string;
  code?: string;
  retryAt?: string;
  mediaId?: string;
  coverId?: string;
  images?: Record<string, string>;
  messageId?: number;
  externalPostId?: string;
  externalUrl?: string;
}

function receiptFile(workspace: string, id: string) {
  if (!/^[a-f0-9]{64}$/.test(id)) throw new Error('请输入有效的渠道回执 ID。');
  return path.join(workspace, '.aimake', 'channel-receipts', id, 'receipt.json');
}

export async function readChannelReceipt(workspace: string, id: string): Promise<ChannelReceipt> {
  const file = receiptFile(workspace, id);
  await assertRealPathWithinRoot(workspace, file);
  const receipt: ChannelReceipt = JSON.parse(await fs.readFile(file, 'utf8'));
  if (receipt.id !== id) throw new Error('渠道回执 ID 与文件不匹配。');
  return receipt;
}

export function receiptId(parts: readonly unknown[]) {
  return sha256Hex(JSON.stringify(parts));
}

export async function runChannelOperation(
  workspace: string,
  initial: Omit<ChannelReceipt, 'state' | 'step' | 'attempts' | 'updatedAt'>,
  operation: (receipt: ChannelReceipt, save: () => Promise<void>) => Promise<void>,
  reconcileDraft = false,
): Promise<ChannelReceipt> {
  const file = receiptFile(workspace, initial.id);
  const dir = await ensureChildDirectory(workspace, '.aimake', 'channel-receipts', initial.id);
  const release = await lockfile.lock(dir, { retries: { retries: 15, minTimeout: 50, maxTimeout: 500 }, stale: 60_000 });
  try {
    let receipt: ChannelReceipt;
    try {
      receipt = await readChannelReceipt(workspace, initial.id);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      receipt = { ...initial, updatedAt: '', state: 'preparing', step: 'prepare', attempts: 0 };
    }
    if (['draft_saved', 'notified', 'published'].includes(receipt.state)) return receipt;
    if (receipt.state === 'unknown' && !(reconcileDraft && receipt.step === 'draft_add')) return receipt;
    if (receipt.retryAt && Date.parse(receipt.retryAt) > Date.now()) return receipt;
    const save = async () => {
      receipt.updatedAt = new Date().toISOString();
      const temporary = path.join(dir, `${randomUUID()}.tmp`);
      const handle = await fs.open(temporary, 'wx', 0o600);
      try {
        await handle.writeFile(JSON.stringify(receipt, null, 2) + '\n');
        await handle.sync();
      } finally { await handle.close(); }
      await fs.rename(temporary, file);
    };
    receipt.attempts++;
    delete receipt.code;
    delete receipt.retryAt;
    await operation(receipt, save);
    await save();
    return receipt;
  } finally { await release(); }
}
