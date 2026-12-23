import type { JobChannel } from '../../jobs/job-bus.js';
import type { SellerPublishAdapter } from './types.js';
import { wechatPublishAdapter } from './wechat-adapter.js';
import { xPublishAdapter } from './x-adapter.js';
import { xhsPublishAdapter } from './xhs-adapter.js';

export * from './types.js';
export * from './preflight.js';
export * from './x-adapter.js';
export * from './xhs-adapter.js';
export * from './wechat-adapter.js';
export * from './postiz-adapter.js';

const ADAPTER_REGISTRY: Partial<Record<JobChannel, SellerPublishAdapter>> = {
  x: xPublishAdapter,
  xhs: xhsPublishAdapter,
  wechat: wechatPublishAdapter,
};

export function getSellerPublishAdapter(channel: JobChannel): SellerPublishAdapter | null {
  return ADAPTER_REGISTRY[channel] ?? null;
}

export function listSupportedSellerChannels(): JobChannel[] {
  return Object.keys(ADAPTER_REGISTRY) as JobChannel[];
}
