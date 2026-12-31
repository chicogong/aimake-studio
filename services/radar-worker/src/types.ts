export type RadarChannel = 'all' | 'aimake' | 'workdeck' | 'voice-ai';
export type RadarTagChannel = 'aimake' | 'workdeck' | 'voice-ai';
export type VoiceRadarCategory = '端到端语音' | 'TTS' | 'ASR' | 'RTC 与打断' | '开源框架';
export type RadarSourceKind = 'hackernews' | 'github' | 'rss' | 'dailyhot';

export interface UnifiedRadarItem {
  id: string;
  source: string;
  title: string;
  url: string;
  discussionUrl?: string;
  publishedAt: string;
  summary?: string;
  score?: number;
  category?: 'ai-tech' | 'social' | 'creative' | 'dev' | 'real-discussion' | string;
  suggestedTemplate?: string;
  suggestedAspectRatio?: '3:4' | '16:9' | '4:5' | '9:16';
  author?: string;
  hotness?: string;
  sourceKind: RadarSourceKind;
  authenticityScore: number;
  channels: RadarTagChannel[];
  lang: 'zh' | 'en';
  tags?: string[];
  voiceCategory?: VoiceRadarCategory;
}

export interface RadarFeedPayload {
  version: '1';
  channel: RadarChannel;
  generatedAt: string;
  windowDays: number;
  count: number;
  items: UnifiedRadarItem[];
}

export interface SourceHealth {
  id: string;
  ok: boolean;
  count: number;
  latencyMs: number;
  error?: string;
}

export interface RadarHealthPayload {
  version: '1';
  status: 'ok' | 'degraded';
  updatedAt: string;
  lastGoodAt?: string;
  totalItems: number;
  channelCounts: Record<RadarChannel, number>;
  sources: SourceHealth[];
}

export interface RadarKVStore {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

export interface WorkerEnv {
  RADAR_KV: RadarKVStore;
  RADAR_WINDOW_DAYS?: string;
  RADAR_ADMIN_TOKEN?: string;
  DAILYHOT_API_BASE?: string;
  ARXIV_FEED_URL?: string;
  EXTRA_RSS_FEEDS?: string;
}

export interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}
