export type SampleLocale = 'zh' | 'en' | 'ja' | 'ko';
export const NEWS_WINDOW_DAYS = 30;

export interface NewsTopic {
  publishedAt: string;
  publisher: string;
  sourceUrl: string;
  discussionUrl: string;
}

export interface CuratedTechSample {
  key: string;
  folder: string;
  deck: string;
  cover: string;
  secondaryCover?: string;
  photo?: string;
  extraPhotos?: string[];
  notes?: string;
  news?: NewsTopic;
  format: 'cards' | 'presentation';
  description: Record<SampleLocale, string>;
}

export const CURATED_TECH_SAMPLES: readonly CuratedTechSample[] = [
  {
    key: 'cygnus_xl',
    folder: 'news-cygnus-xl',
    deck: 'xiaohongshu.deck.md',
    cover: 'showcase/cygnus-xl.webp',
    photo: 'launch.jpg',
    extraPhotos: ['ohalo.jpg'],
    notes: 'fact-check.md',
    news: {
      publishedAt: '2026-11-29',
      publisher: 'NASA',
      sourceUrl: 'https://www.nasa.gov/news-release/nasa-science-cargo-launch-aboard-northrop-grumman-crs-25/',
      discussionUrl: 'https://www.reddit.com/r/spacex/comments/1y4gqu1/rspacex_cygnus_crs2_ng25_official_launch/',
    },
    format: 'cards',
    description: {
      zh: '天鹅座 XL 带着约五吨货物前往空间站。翻开货单，看看舱内的一套种植实验。',
      en: 'Inside Cygnus XL’s five-tonne shipment to the space station is an experiment in watering crops in orbit.',
      ja: '宇宙ステーションへ向かう約5トンの荷物。シグナスXLには、微小重力で植物に水を届ける実験装置も積まれている。',
      ko: '우주정거장으로 향하는 약 5톤의 화물. 시그너스 XL에는 미세중력에서 식물에 물을 공급하는 실험 장치도 실렸다.',
    },
  },
  {
    key: 'bonsai_27b',
    folder: 'news-bonsai-27b',
    deck: 'xiaohongshu.deck.md',
    cover: 'showcase/bonsai-27b.webp',
    secondaryCover: 'showcase/bonsai-benchmarks.webp',
    photo: 'compression.jpg',
    notes: 'fact-check.md',
    news: {
      publishedAt: '2026-11-24',
      publisher: 'PrismML',
      sourceUrl: 'https://prismml.com/news/bonsai-2-5-27b',
      discussionUrl: 'https://www.reddit.com/r/LocalLLM/comments/1y4v372/ternary_bonsai_25_27b_coding_agent_on_an_8_gb/',
    },
    format: 'cards',
    description: {
      zh: '权重约 5.9 GB。8 GB 显卡跑短任务的社区经验，能用来判断长期运行吗？',
      en: 'The weights fit in about 5.9 GB. What does one short run on an 8 GB GPU tell us about longer tasks?',
      ja: '重みは約5.9 GB。8 GB GPUの短い実測から、長時間の運用をどこまで判断できる？',
      ko: '가중치는 약 5.9 GB. 8 GB GPU의 짧은 실행으로 장시간 작업을 얼마나 판단할 수 있을까?',
    },
  },
  {
    key: 'genie_4_weather',
    folder: 'news-genie-4',
    deck: 'xiaohongshu.deck.md',
    cover: 'showcase/genie-4-weather.webp',
    photo: 'weather-shift.jpg',
    notes: 'fact-check.md',
    news: {
      publishedAt: '2026-11-18',
      publisher: 'Google DeepMind',
      sourceUrl: 'https://blog.google/innovation-and-ai/models-and-research/google-deepmind/genie-4-now-available-project-genie/',
      discussionUrl: 'https://x.com/GoogleDeepMind/status/2123117733709586849',
    },
    format: 'cards',
    description: {
      zh: 'Genie 4 上线 Project Genie。让雨停后，环境声能跟着变吗？走回来还认识这条路吗？',
      en: 'Genie 4 arrives in Project Genie. Change the weather, listen for the sound, then walk back to check what stayed put.',
      ja: 'Genie 4がProject Genieに登場。天気を変えると音も変わる？ 引き返しても同じ道だと分かる？',
      ko: 'Project Genie에 Genie 4가 출시됐다. 날씨를 바꾸면 소리도 바뀔까? 돌아왔을 때도 같은 길일까?',
    },
  },
  {
    key: 'gpt_62_context',
    folder: 'news-gpt-62-context',
    deck: 'briefing.deck.md',
    cover: 'showcase/gpt-62-context.webp',
    notes: 'fact-check.md',
    news: {
      publishedAt: '2026-11-17',
      publisher: 'OpenAI',
      sourceUrl: 'https://openai.com/index/introducing-gpt-6-2-astra-sol/',
      discussionUrl: 'https://github.com/openai/codex/issues/62638',
    },
    format: 'presentation',
    description: {
      zh: 'GPT‑6.2 的 API 上限和 Codex 用户报告的会话预算，怎样核对？换个会话又要带走哪些资料？',
      en: 'The API lists a million-token window. A Codex user reports a different budget. What should travel with a project between sessions?',
      ja: 'GPT‑6.2のAPI上限とCodex利用者が報告した会話予算を照合し、引き継ぎに必要な情報を考える。',
      ko: 'GPT‑6.2 API 한도와 Codex 사용자가 보고한 세션 한도를 비교하고, 세션 간에 전달할 정보를 살펴본다.',
    },
  },
  {
    key: 'safe_ai_edit',
    folder: 'creative-tech',
    deck: 'safe-ai-edit.deck.md',
    cover: 'showcase/safe-ai-edit.webp',
    format: 'presentation',
    description: {
      zh: '让 AI 缩短一行标题。确认差异，再写入原稿，必要时还原。',
      en: 'Shorten one headline, review the changes, then apply or undo the edit.',
      ja: '見出しを1行短くして変更差分を確認し、適用や復元を試します。',
      ko: '제목 한 줄을 줄이고 변경점을 검토한 후 적용하거나 되돌립니다.',
    },
  },
  {
    key: 'raster_export',
    folder: 'creative-tech',
    deck: 'raster-export.deck.md',
    cover: 'showcase/raster-export.webp',
    format: 'cards',
    description: {
      zh: '用同一张图卡比较 1× 和 2×，看清输出像素、文件大小和使用场景。',
      en: 'Export the same card at 1× and 2× to compare pixels, file size, and use cases.',
      ja: '同じカードを1×と2×で書き出し、画素数とファイルサイズを比較。',
      ko: '같은 카드를 1×와 2×로 내보내 픽셀 수와 파일 크기를 비교합니다.',
    },
  },
];

export function recentNews<T extends { news?: NewsTopic }>(items: readonly T[], asOf = new Date()) {
  const today = Date.parse(asOf.toISOString().slice(0, 10));
  return items.filter((item): item is T & { news: NewsTopic } => {
    if (!item.news) return false;
    const published = Date.parse(item.news.publishedAt);
    return published <= today && today < newsExpiresAt(item.news);
  }).sort((a, b) => b.news.publishedAt.localeCompare(a.news.publishedAt));
}

export function newsExpiresAt(topic: NewsTopic): number {
  return Date.parse(topic.publishedAt) + NEWS_WINDOW_DAYS * 24 * 60 * 60 * 1000;
}
