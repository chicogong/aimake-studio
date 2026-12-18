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
    key: 'craft_economy_2026',
    folder: 'news-craft-economy-2026',
    deck: 'xiaohongshu.deck.md',
    cover: 'showcase/craft-economy-2026.webp',
    photo: 'craft-workshop.jpg',
    notes: 'fact-check.md',
    news: {
      publishedAt: '2026-12-16',
      publisher: 'McKinsey · Foresight Factory',
      sourceUrl: 'https://www.mckinsey.com/industries/consumer-packaged-goods/our-insights/state-of-consumer',
      discussionUrl: 'https://blog.mean.ceo/consumer-trends-december-2026/',
    },
    format: 'cards',
    description: {
      zh: '29% 消费者开始用 AI 辅助节日比价后，品牌信任正从流量明星迅速回流到真实手艺与专业人士。',
      en: 'With 29% of shoppers using AI for holiday comparisons, consumer trust is shifting decisively from celebrity ads back to visible craft.',
      ja: '消費者の29%がAIで比較検討する2026年末、信頼は有名人広告から本物の職人技と専門性へ回帰している。',
      ko: '소비자의 29%가 AI로 가격을 비교하는 2026년 말, 신뢰는 셀럽 광고에서 진짜 장인정신과 전문성으로 이동하고 있다.',
    },
  },
  {
    key: 'glowing_robot_skin_2026',
    folder: 'news-glowing-robot-skin',
    deck: 'xiaohongshu.deck.md',
    cover: 'showcase/glowing-robot-skin.webp',
    photo: 'glowing-robot-skin.jpg',
    notes: 'fact-check.md',
    news: {
      publishedAt: '2026-12-15',
      publisher: 'ScienceDaily · Small Structures',
      sourceUrl: 'https://www.sciencedaily.com/releases/2026/12/261211205618.htm',
      discussionUrl: 'https://www.sciencedaily.com/releases/2026/12/261211205618.htm',
    },
    format: 'cards',
    description: {
      zh: '无需电池与复杂电路，柔性光纤让软体机器人在每次弯曲时发出可见光，为医疗与搜救打开无源感知新路径。',
      en: 'Battery-free flexible optical fibers make soft robots glow with every bend, turning mechanical strain directly into visible light.',
      ja: '電池不要の柔軟な光ファイバーがソフトロボットの動きを光で可視化。医療・救助ロボットの軽量化を切り拓く。',
      ko: '배터리 없는 유연 광섬유가 소프트 로봇의 움직임을 빛으로 바꾸어 의료·구조 로봇의 무전원 센싱을 연다.',
    },
  },
  {
    key: 'virgil_turntable_2026',
    folder: 'news-virgil-turntable',
    deck: 'xiaohongshu.deck.md',
    cover: 'showcase/virgil-turntable.webp',
    photo: 'virgil-turntable.jpg',
    notes: 'fact-check.md',
    news: {
      publishedAt: '2026-12-15',
      publisher: 'Designboom',
      sourceUrl: 'https://www.designboom.com/design/designboom-unpacked-2026-stories-objects-ideas/',
      discussionUrl: 'https://www.designboom.com/design/designboom-unpacked-2026-stories-objects-ideas/',
    },
    format: 'cards',
    description: {
      zh: 'McIntosh 将 Virgil Abloh 未公开黑胶唱机设计变为现实，和发光虫胶、发声石雕一起定义 2026 触感器物回归潮。',
      en: 'McIntosh brings Virgil Abloh’s unseen turntable to life, anchoring 2026’s wider return to sculptural, tactile objects.',
      ja: 'McIntoshがヴァージル・アブローの未公開ターンテーブルを実現。2026年の触覚的な器物回帰を象徴する。',
      ko: '매킨토시가 버질 아블로의 미공개 턴테이블을 현실로 구현하며 2026년 촉각적 오브제 회귀 흐름을 이끈다.',
    },
  },
  {
    key: 'titlis_tower_2026',
    folder: 'news-titlis-tower',
    deck: 'xiaohongshu.deck.md',
    cover: 'showcase/titlis-tower.webp',
    photo: 'titlis-tower.jpg',
    notes: 'fact-check.md',
    news: {
      publishedAt: '2026-12-14',
      publisher: 'Dezeen',
      sourceUrl: 'https://www.dezeen.com/2026/12/14/best-architecture-2026-review/',
      discussionUrl: 'https://www.dezeen.com/2026/06/11/herzog-de-meuron-titlis-tower/',
    },
    format: 'cards',
    description: {
      zh: 'Herzog & de Meuron 把阿尔卑斯雪山旧天线塔改造成十字悬挑观景雕塑，入选 2026 年度全球最佳建筑。',
      en: 'Herzog & de Meuron turns an Alpine antenna tower into a cantilevered glass landmark, leading the best architecture of 2026.',
      ja: 'ヘルツォーク＆ド・ムーロンがアルプスの旧電波塔をガラスの展望彫刻へ刷新。2026年の注目建築を巡る。',
      ko: '헤르조그 앤 드 뫼롱이 알프스 옛 송신탑을 유리 전망 타워로 재탄생시켰다. 2026년 최고의 건축을 살펴본다.',
    },
  },
  {
    key: 'la_marzocco_retro',
    folder: 'news-la-marzocco',
    deck: 'xiaohongshu.deck.md',
    cover: 'showcase/la-marzocco.webp',
    photo: 'la-marzocco.jpg',
    notes: 'fact-check.md',
    news: {
      publishedAt: '2026-12-10',
      publisher: 'La Marzocco',
      sourceUrl: 'https://www.dezeen.com/2026/12/10/new-colourways-la-marzocco-coffee-machines/',
      discussionUrl: 'https://www.youtube.com/shorts/Nzo-enX-D3U',
    },
    format: 'cards',
    description: {
      zh: '创立于 1927 年的佛罗伦萨咖啡机品牌推出奶油白、深蓝与拉丝钢三款家用新色，并拿下首个意式机 B Corp 认证。',
      en: 'La Marzocco brings Crème, Blue, and Brushed Steel to its home espresso line while earning B Corp certification.',
      ja: '1927年創業のラ・マルゾッコが家庭用モデルに新3色を追加。レトロな造形と耐久設計の魅力を紐解く。',
      ko: '1927년 설립된 라 마르조코가 홈 에스프레소 라인에 크림·블루·브러시드 스틸 신색상을 선보였다.',
    },
  },
  {
    key: 'ai_economy_dec_2026',
    folder: 'news-ai-economy-2026',
    deck: 'briefing.deck.md',
    cover: 'showcase/ai-economy-2026.webp',
    photo: 'ai-economy-desk.jpg',
    notes: 'fact-check.md',
    news: {
      publishedAt: '2026-12-12',
      publisher: 'ZDNET · Industry Brief',
      sourceUrl: 'https://www.zdnet.com/innovation/ai-winners-losers-2026/',
      discussionUrl: 'https://www.zdnet.com/innovation/ai-winners-losers-2026/',
    },
    format: 'presentation',
    description: {
      zh: '闭源模型降价 46%、企业预算 86% 集中在头部两家、AI 岗位同比大增 72%——一页看清 2026 年末行业格局。',
      en: 'Closed-model prices down 46%, 86% of enterprise API spend concentrated at the top two labs, and AI jobs up 72% YoY.',
      ja: '商用モデルの価格46%下落、企業予算の86%集中、AI求人72%増——2026年末の業界動向を4つの指標で整理。',
      ko: '폐쇄형 모델 가격 46% 하락, 기업 API 지출 86% 집중, AI 채용 72% 증가 — 2026년 말 AI 산업을 4개 지표로 본다.',
    },
  },
  {
    key: 'pantone_2027_aqua',
    folder: 'news-pantone-2027',
    deck: 'xiaohongshu.deck.md',
    cover: 'showcase/pantone-2027.webp',
    secondaryCover: 'showcase/pantone-palette.webp',
    photo: 'aqua-splash.jpg',
    notes: 'fact-check.md',
    news: {
      publishedAt: '2026-12-01',
      publisher: 'Pantone',
      sourceUrl: 'https://www.jukeboxprint.com/blog/pantone-color-of-the-year-2027',
      discussionUrl: 'https://www.dezeen.com/2026/12/11/20x20-dezeen-weekly/',
    },
    format: 'cards',
    description: {
      zh: 'Pantone 2027 年度色 Aqua Splash（#85CED1）从纯白回归海玻璃水青，附屏幕/印刷色值与三组实用配色方案。',
      en: 'Pantone names Aqua Splash (#85CED1) for 2027 — HEX, RGB, CMYK specs and three print-ready colour pairings.',
      ja: 'Pantone 2027年の色は「Aqua Splash（#85CED1）」。印刷・画面の色値と3つの配色アイデアを解説。',
      ko: '팬톤 2027 올해의 컬러 Aqua Splash(#85CED1). HEX·RGB·CMYK 수치와 실전 배색 3가지를 정리했다.',
    },
  },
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
