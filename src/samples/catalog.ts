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
  cardArt?: string;
  coverTitles?: Record<SampleLocale, string>;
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
    coverTitles: {
      zh: '27B 只占 5.9 GB？', en: 'Can a 27B model fit in 5.9 GB?',
      ja: '27Bモデルが5.9 GBに収まる？', ko: '27B 모델이 5.9GB에 들어갈까?',
    },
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
    key: 'anthropic_six_weeks',
    folder: 'news-anthropic-six-weeks',
    deck: 'issue.deck.md',
    cover: 'showcase/anthropic-six-weeks.webp',
    secondaryCover: 'showcase/anthropic-two-clocks.webp',
    coverTitles: {
      zh: 'Anthropic 为何多等至少六周？', en: 'Why wait at least six weeks?',
      ja: 'なぜ少なくとも6週間待つのか', ko: '왜 최소 6주를 더 기다릴까?',
    },
    photo: 'compute-interval.jpg',
    extraPhotos: ['datacentre-calendar.jpg'],
    notes: 'fact-check.md',
    format: 'cards',
    news: {
      publishedAt: '2026-11-30', publisher: 'Dario Amodei',
      sourceUrl: 'https://darioamodei.com/post/we-must-pace-the-frontier-part-2',
      discussionUrl: 'https://news.ycombinator.com/item?id=50699609',
    },
    description: {
      zh: '六周与十四天，两只时钟分别从哪一步开始？一张读懂模型延期新闻的核对卡。',
      en: 'Six weeks and fourteen days measure different decisions. A checklist for reading model-delay headlines.',
      ja: '6週間と14日。それぞれの起点を確かめる、モデル延期報道のチェックリスト。',
      ko: '6주와 14일은 언제부터 세는 걸까? AI 모델 일정 기사를 읽는 확인표.',
    },
  },
  {
    key: 'cygnus_capture',
    folder: 'news-cygnus-capture',
    deck: 'issue.deck.md',
    cover: 'showcase/cygnus-capture.webp',
    cardArt: 'showcase/cygnus-capture-card.webp',
    secondaryCover: 'showcase/cygnus-capture-clocks.webp',
    coverTitles: {
      zh: '抓住货船，就能开舱吗？', en: 'When can the cargo hatch open?',
      ja: '宇宙船をつかめば、ハッチは開く？', ko: '화물선을 잡으면 바로 해치를 열까?',
    },
    photo: 'arm-paper.jpg',
    extraPhotos: ['nasa-capture.jpg', 'port-sequence.jpg'],
    notes: 'fact-check.md',
    format: 'cards',
    news: {
      publishedAt: '2026-12-01', publisher: 'NASA',
      sourceUrl: 'https://www.nasa.gov/blogs/spacestation/2026/12/01/cygnus-xl-installed-on-station-for-cargo-operations/',
      discussionUrl: 'https://www.reddit.com/r/spacex/comments/1y4gqu1/rspacex_cygnus_crs2_ng25_official_launch/',
    },
    description: {
      zh: '从机械臂抓取到安装，实际相隔 2 小时 43 分钟。跟着 NASA 现场照片，辨认直播中的三道工序。',
      en: 'Capture came 2 hours 43 minutes before installation. Read the three steps behind the NASA image.',
      ja: '捕獲から取り付けまでは2時間43分。NASAの実写から、ハッチを開けるまでの手順を読み解く。',
      ko: '로봇팔 포획에서 설치까지 2시간 43분. NASA 사진으로 해치를 열기까지의 과정을 살펴본다.',
    },
  },
  {
    key: 'clipstral_image_search',
    folder: 'news-clipstral-image-search',
    deck: 'issue.deck.md',
    cover: 'showcase/clipstral-image-search.webp',
    cardArt: 'showcase/clipstral-card.webp',
    photo: 'archive.jpg',
    extraPhotos: ['nasa-miss.jpg', 'rank-comparison.jpg', 'prism-index.jpg'],
    notes: 'fact-check.md',
    format: 'cards',
    news: {
      publishedAt: '2026-11-30', publisher: 'Mistral AI',
      sourceUrl: 'https://mistral.ai/news/mistral-multimodal-embed/',
      discussionUrl: 'https://news.ycombinator.com/item?id=50699993',
    },
    description: {
      zh: '用六句中文搜 30 张图。找飞船实拍时，首位却是纸雕。逐题对比主题词和详细描述的结果。',
      en: 'Six queries, 30 images. For a real cargo-ship photo, a paper model came first. Compare short and detailed searches.',
      ja: '中国語の6問で30枚を検索。貨物船の実写を探すと紙細工が首位に。短い語と詳しい文を比べた。',
      ko: '중국어 질의 6개로 이미지 30장을 검색했다. 화물선 실사진 대신 종이 모형이 1위가 된 사례를 살펴본다.',
    },
  },
  {
    key: 'euclid_first_quasar',
    folder: 'news-euclid-first-quasar',
    deck: 'issue.deck.md',
    cover: 'showcase/euclid-first-quasar.webp',
    photo: 'euclid-j1504.jpg',
    extraPhotos: ['accretion-concept.jpg'],
    notes: 'fact-check.md',
    format: 'cards',
    news: {
      publishedAt: '2026-11-24', publisher: 'Euclid Collaboration',
      sourceUrl: 'https://arxiv.org/abs/2611.31385',
      discussionUrl: 'https://news.ycombinator.com/item?id=50672748',
    },
    description: {
      zh: '从 Euclid 看到的小红点，到约 3.6 亿个太阳质量的黑洞，读懂三个观测数字。',
      en: 'From a red dot to a black hole of roughly 360 million solar masses: follow the evidence in three numbers.',
      ja: '赤い点から太陽約3億6000万個分の質量へ。観測を読み解く三つの数字。',
      ko: '작은 붉은 점에서 태양 약 3억 6천만 개 질량까지. 세 숫자로 보는 관측의 근거.',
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
