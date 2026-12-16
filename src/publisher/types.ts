export const VALID_PUBLISH_PLATFORMS = ['wechat', 'zhihu', 'juejin', 'xiaohongshu', 'pack'] as const;
export type PublishPlatform = typeof VALID_PUBLISH_PLATFORMS[number] | 'all';

export interface PublishOptions {
  targets?: PublishPlatform[];
  draft?: boolean;
  browser?: boolean;
  chromePort?: number;
  outDir?: string;
  tags?: string[];
  category?: string;
  topics?: string[];
  author?: string;
  coverImage?: string;
  workspaceDir?: string;
  noJournal?: boolean;
  asJson?: boolean;
  editorNote?: string;
}

export interface PlatformPublishResult {
  platform: PublishPlatform;
  status: 'published' | 'draft_saved' | 'editor_opened' | 'partial' | 'packaged' | 'skipped' | 'failed';
  url?: string;
  editorUrl?: string;
  filePath?: string;
  wordCount?: number;
  message?: string;
  error?: string;
}

export interface PlatformFormattedContent {
  platform: PublishPlatform;
  title: string;
  content: string;
  format: 'html' | 'markdown' | 'text';
  wordCount: number;
  fileName: string;
  metadata?: Record<string, unknown>;
}

export interface DeliveryCitation {
  url: string;
  bundledPath?: string;
  label?: string;
  slide?: number;
}

export interface PublishSummary {
  sourceFile: string;
  sourceSha256: string;
  receiptPath: string;
  memoryRecord?: string;
  memoryError?: string;
  journalError?: string;
  /** Paths in the bundle, including the rendered artwork when the source is a storyboard. */
  artifacts: string[];
  citations: DeliveryCitation[];
  style?: { template: string; aspect: string; edition?: string; persona?: string; accentColor?: string; locale: string };
  title: string;
  bundleDir?: string;
  timestamp: string;
  results: PlatformPublishResult[];
}
