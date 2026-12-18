export type PlaygroundLocale = 'zh-CN' | 'en-US' | 'ja-JP' | 'ko-KR';

export interface PlaygroundUiCopy {
  htmlLang: PlaygroundLocale;
  pageTitle: string;
  pageDescription: string;
  toggleSidebarTitle: string;
  toggleSidebarAria: string;
  brandAria: string;
  brandName: string;
  badgeText: string;
  restoreDraft: string;
  viewSwitchAria: string;
  modePreviewTitle: string;
  modePreviewLabel: string;
  modeEditTitle: string;
  modeEditLabel: string;
  openTemplatesAria: string;
  openTemplatesLabel: string;
  aspectAria: string;
  aspectOptions: Array<{ value: string; label: string; selected?: boolean }>;
  localAiTitle: string;
  localAiLabel: string;
  openExportTitle: string;
  openExportLabel: string;
  sampleSelectTitle: string;
  templateSelectTitle: string;
  sidebarAria: string;
  recentNewsHeading: string;
  openDraftButton: string;
  editorModeAria: string;
  tabCardLabel: string;
  tabSourceLabel: string;
  humanizeTitle: string;
  humanizeLabel: string;
  cardEditorAria: string;
  addSlideTitle: string;
  addSlideLabel: string;
  dupSlideTitle: string;
  dupSlideLabel: string;
  delSlideTitle: string;
  delSlideLabel: string;
  fieldEyebrowLabel: string;
  fieldEyebrowPlaceholder: string;
  fieldTitleLabel: string;
  fieldTitlePlaceholder: string;
  fieldSubtitleLabel: string;
  fieldSubtitlePlaceholder: string;
  fieldBulletsLabel: string;
  fieldBulletsPlaceholder: string;
  pageImageGroupAria: string;
  pageImageAddLabel: string;
  coverBackgroundLabel: string;
  fieldExtraLabel: string;
  fieldExtraPlaceholder: string;
  sourceHeadLabel: string;
  snippetMetric: string;
  snippetMermaid: string;
  snippetCompare: string;
  snippetCode: string;
  snippetQuote: string;
  snippetSlide: string;
  sourceHumanizeTitle: string;
  sourcePlaceholder: string;
  charCountInit: string;
  draftSavedLocal: string;
  stageInfoAria: string;
  deckLoading: string;
  localeAria: string;
  sourcesToggleLabel: string;
  previewIframeTitle: string;
  workbarAria: string;
  appearanceTitle: string;
  appearanceOptions: Array<{ value: string; label: string }>;
  workbarHint: string;
  dockToolbarAria: string;
  prevSlideTitle: string;
  nextSlideTitle: string;
  zoomOutTitle: string;
  zoomResetTitle: string;
  zoomResetAria: string;
  zoomAutoLabel: string;
  zoomInTitle: string;
  viewModeAria: string;
  viewModeTitle: string;
  viewModeSingleLabel: string;
  fullscreenTitle: string;
  localAiDialogTitle: string;
  closeLabel: string;
  localAiDialogLead: string;
  downloadForAiButton: string;
  desktopImportLink: string;
  localAiDialogCliPrefix: string;
  localAiDialogCliSuffix: string;
  templateDrawerAria: string;
  templateDrawerTitle: string;
  templateSearchPlaceholder: string;
  templateCategories: Array<{ key: string; label: string }>;
  exportDrawerAria: string;
  exportDrawerTitle: string;
  exportWechatTitle: string;
  exportWechatDesc: string;
  exportWechatBtn: string;
  exportPngTitle: string;
  exportPngDesc: string;
  exportPngLink: string;
  exportPngBtnAria: string;
  exportPngBtn: string;
  exportZipTitle: string;
  exportZipDesc: string;
  exportZipLink: string;
  exportZipBtnAria: string;
  exportZipBtn: string;
  exportHtmlTitle: string;
  exportHtmlDesc: string;
  exportHtmlBtnAria: string;
  exportHtmlBtn: string;
  exportPdfTitle: string;
  exportPdfDesc: string;
  exportPdfBtn: string;
  exportMdTitle: string;
  exportMdDesc: string;
  exportMdBtn: string;
  sourcesDrawerTitle: string;
  closeSourcesAria: string;
  demoBarAria: string;
  demoBarLabel: string;
  demoSceneCafe: string;
  demoScenePpt: string;
  demoSceneEdu: string;
  demoSceneTech: string;
  demoSkeletonBtn: string;
  demoStyleSwiss: string;
  demoStyleWarm: string;
  demoStyleNeon: string;
  demoByoaBtn: string;
  demoBarCollapseAria: string;
  demoBarExpandAria: string;
  byoaSectionTitle: string;
  byoaTopicLabel: string;
  byoaTopicPlaceholder: string;
  byoaSceneLabel: string;
  byoaPreviewLabel: string;
  byoaCopyBtn: string;
  byoaCopiedBtn: string;
  splitBannerPrompt: string;
  splitBannerApply: string;
  splitBannerUndo: string;
}

export const PLAYGROUND_I18N: Record<PlaygroundLocale, PlaygroundUiCopy> = {
  'zh-CN': {
    htmlLang: 'zh-CN',
    pageTitle: 'Aimake 在线工坊 · 零安装交互式体验 (Live Web Playground)',
    pageDescription:
      '无需下载安装，在浏览器中直接体验 Aimake（爱创）36 套高颜值设计系统与多模态编译排版。写 Markdown，实时编译幻灯片，一键复制微信公众号富文本或导出作品。',
    toggleSidebarTitle: '收起/展开样稿栏 (⌘)',
    toggleSidebarAria: '切换样稿栏',
    brandAria: 'Aimake 爱创工坊首页',
    brandName: 'Aimake 爱创工坊',
    badgeText: '体验馆',
    restoreDraft: '恢复上次草稿',
    viewSwitchAria: '视图切换',
    modePreviewTitle: '沉浸大画布预览',
    modePreviewLabel: '预览',
    modeEditTitle: '编辑文字、原稿或配图',
    modeEditLabel: '编辑',
    openTemplatesAria: '选择模板',
    openTemplatesLabel: '模板',
    aspectAria: '画幅比例',
    aspectOptions: [
      { value: 'auto', label: '自动画幅', selected: true },
      { value: '3:4', label: '3:4 小红书' },
      { value: '4:5', label: '4:5 长图' },
      { value: '16:9', label: '16:9 宽屏' },
      { value: '9:16', label: '9:16 竖屏' },
      { value: '1:1', label: '1:1 方图' },
    ],
    localAiTitle: '转交本地工坊与多 Agent 协作',
    localAiLabel: '本地工坊',
    openExportTitle: '导出公众号富文本、PNG、PDF 或原稿',
    openExportLabel: '导出',
    sampleSelectTitle: '载入示范原稿',
    templateSelectTitle: '切换 36 套设计模板',
    sidebarAria: '工作区导航',
    recentNewsHeading: '近 30 天新闻',
    openDraftButton: '打开原稿',
    editorModeAria: '编辑模式',
    tabCardLabel: '单页微调',
    tabSourceLabel: 'Markdown 原稿',
    humanizeTitle: '一键清理常见 AI 套话',
    humanizeLabel: '去套话',
    cardEditorAria: '卡片可视化编辑',
    addSlideTitle: '新增一页卡片',
    addSlideLabel: '+ 新增页',
    dupSlideTitle: '复制当前卡片',
    dupSlideLabel: '复制',
    delSlideTitle: '删除当前卡片',
    delSlideLabel: '删除',
    fieldEyebrowLabel: '章节标签',
    fieldEyebrowPlaceholder: '例如：NEXT CRAFT · 01',
    fieldTitleLabel: '标题',
    fieldTitlePlaceholder: '输入核心标题...',
    fieldSubtitleLabel: '副标题',
    fieldSubtitlePlaceholder: '补充一句阐述观点...',
    fieldBulletsLabel: '正文（每行一条）',
    fieldBulletsPlaceholder: '- 第一条论据&#10;- 第二条数据支撑',
    pageImageGroupAria: '本页图片',
    pageImageAddLabel: '添加本页插图',
    coverBackgroundLabel: '用作封面背景',
    fieldExtraLabel: '图表与引文',
    fieldExtraPlaceholder: '保留或编辑本页的图表、指标、对比或金句模块...',
    sourceHeadLabel: '原稿 (.deck.md)',
    snippetMetric: '+指标',
    snippetMermaid: '+流程图',
    snippetCompare: '+对比',
    snippetCode: '+代码',
    snippetQuote: '+金句',
    snippetSlide: '+加页',
    sourceHumanizeTitle: '清理常见套话',
    sourcePlaceholder: '在此编写或粘贴 Markdown 原稿…',
    charCountInit: '0 字符 · 0 页',
    draftSavedLocal: '草稿保存在此浏览器',
    stageInfoAria: '作品信息',
    deckLoading: '作品加载中',
    localeAria: '语种',
    sourcesToggleLabel: '来源',
    previewIframeTitle: '作品预览',
    workbarAria: '工坊工具栏',
    appearanceTitle: '工坊外观',
    appearanceOptions: [
      { value: 'system', label: '跟随系统' },
      { value: 'light', label: '浅色' },
      { value: 'paper', label: '暖纸色' },
      { value: 'dark', label: '深色' },
    ],
    workbarHint: '双击画布标题可直接改字',
    dockToolbarAria: '翻页与预览',
    prevSlideTitle: '上一页 (← / PageUp)',
    nextSlideTitle: '下一页 (→ / PageDown)',
    zoomOutTitle: '缩小视图',
    zoomResetTitle: '点击重置自适应比例',
    zoomResetAria: '自适应缩放',
    zoomAutoLabel: '自适应',
    zoomInTitle: '放大视图',
    viewModeAria: '平铺全部页面',
    viewModeTitle: '切换单页与全部页面',
    viewModeSingleLabel: '单页视图',
    fullscreenTitle: '全屏预览 (F)',
    localAiDialogTitle: '在本地工坊继续创作',
    closeLabel: '关闭',
    localAiDialogLead:
      '把当前原稿带到本地 Aimake 工坊，配合你的 Gemini App、Codex、Claude Code 或 Grok Bot，在本机完成全网调研、原生生图、批量渲染与多端发布。',
    downloadForAiButton: '下载 .deck.md 原稿',
    desktopImportLink: '在桌面端导入 ↗',
    localAiDialogCliPrefix: '在终端运行 ',
    localAiDialogCliSuffix: ' 启动本地工坊，或直接拖入已下载的原稿继续协作。',
    templateDrawerAria: '设计系统与模版画廊',
    templateDrawerTitle: '36 套设计模板',
    templateSearchPlaceholder: '搜索 36 套设计系统与模板...',
    templateCategories: [
      { key: 'all', label: '全部 (36)' },
      { key: '16:9', label: '16:9 宽屏' },
      { key: '3:4', label: '3:4 小红书' },
      { key: '4:5', label: '4:5 长图' },
      { key: '9:16', label: '9:16 竖屏' },
      { key: '1:1', label: '1:1 方图' },
    ],
    exportDrawerAria: '导出与交付',
    exportDrawerTitle: '交付',
    exportWechatTitle: '一键复制微信公众号富文本',
    exportWechatDesc: '完整携带内联视觉与排版样式，支持直粘微信公众号后台',
    exportWechatBtn: '复制',
    exportPngTitle: '导出当前页 PNG',
    exportPngDesc: '按画稿尺寸生成 2 倍分辨率图片',
    exportPngLink: '下载已生成的 PNG',
    exportPngBtnAria: '导出当前页 PNG',
    exportPngBtn: '导出',
    exportZipTitle: '下载整套 PNG',
    exportZipDesc: '所有页面按顺序打包为 ZIP',
    exportZipLink: '下载已生成的 ZIP',
    exportZipBtnAria: '下载整套 PNG（ZIP）',
    exportZipBtn: '下载 ZIP',
    exportHtmlTitle: '下载 HTML 作品',
    exportHtmlDesc: '一个文件包含全部页面和配图，可离线阅读',
    exportHtmlBtnAria: '下载 HTML 作品',
    exportHtmlBtn: '下载',
    exportPdfTitle: '打印 / 另存为 PDF 演示文稿',
    exportPdfDesc: '矢量排版无损矢量输出，适合邮件简报与线下交付',
    exportPdfBtn: '打印',
    exportMdTitle: '下载 .deck.md 原稿',
    exportMdDesc: '纯本地存储，可在任何终端使用 CLI 批量编译',
    exportMdBtn: '下载',
    sourcesDrawerTitle: '作品来源',
    closeSourcesAria: '关闭作品来源',
    demoBarAria: '活演示快速切换条',
    demoBarLabel: '活演示',
    demoSceneCafe: '探店/上新',
    demoScenePpt: '季度复盘',
    demoSceneEdu: '读书知识卡',
    demoSceneTech: '科技图刊',
    demoSkeletonBtn: '改这份骨架',
    demoStyleSwiss: '瑞士网格',
    demoStyleWarm: '暖纸杂志',
    demoStyleNeon: '霓虹科技',
    demoByoaBtn: '用我的主题让 AI 写',
    demoBarCollapseAria: '收起活演示条',
    demoBarExpandAria: '展开活演示条',
    byoaSectionTitle: '一句话生成你的专属 AI 配方（BYOA）',
    byoaTopicLabel: '一句话主题',
    byoaTopicPlaceholder: '例如：上海新开的社区酸种烘焙店探店，主打无花果欧包和手冲',
    byoaSceneLabel: '场景与画幅',
    byoaPreviewLabel: '即时生成的提示词配方（复制发给 ChatGPT / Claude / Cursor / Codex）',
    byoaCopyBtn: '复制 AI 配方',
    byoaCopiedBtn: '已复制配方 ✓',
    splitBannerPrompt: '检测到长文本，要按段落一键拆成多页卡片吗？',
    splitBannerApply: '一键拆成多页',
    splitBannerUndo: '撤回拆分',
  },
  'en-US': {
    htmlLang: 'en-US',
    pageTitle: 'Aimake Live Web Playground · Zero-Install Studio',
    pageDescription:
      'Try 36 parametric design systems and deterministic Markdown slide compilation directly in your browser. Author .deck.md, preview live, and export inline HTML, PNG, ZIP, or PDF.',
    toggleSidebarTitle: 'Toggle samples sidebar (⌘\\)',
    toggleSidebarAria: 'Toggle samples sidebar',
    brandAria: 'Aimake Studio Home',
    brandName: 'Aimake Studio',
    badgeText: 'Playground',
    restoreDraft: 'Restore previous draft',
    viewSwitchAria: 'View switch',
    modePreviewTitle: 'Immersive stage preview',
    modePreviewLabel: 'Preview',
    modeEditTitle: 'Edit copy, source, or images',
    modeEditLabel: 'Edit',
    openTemplatesAria: 'Choose template',
    openTemplatesLabel: 'Templates',
    aspectAria: 'Aspect ratio',
    aspectOptions: [
      { value: 'auto', label: 'Auto aspect', selected: true },
      { value: '3:4', label: '3:4 Portrait' },
      { value: '4:5', label: '4:5 Carousel' },
      { value: '16:9', label: '16:9 Widescreen' },
      { value: '9:16', label: '9:16 Vertical' },
      { value: '1:1', label: '1:1 Square' },
    ],
    localAiTitle: 'Continue in local Aimake Studio with AI agents',
    localAiLabel: 'Local Studio',
    openExportTitle: 'Export inline HTML, PNG, PDF, or Markdown source',
    openExportLabel: 'Export',
    sampleSelectTitle: 'Load sample deck',
    templateSelectTitle: 'Switch among 36 design templates',
    sidebarAria: 'Workspace navigation',
    recentNewsHeading: 'Last 30 Days',
    openDraftButton: 'Open draft',
    editorModeAria: 'Editor mode',
    tabCardLabel: 'Card form',
    tabSourceLabel: 'Markdown source',
    humanizeTitle: 'Clean common AI clichés',
    humanizeLabel: 'Humanize',
    cardEditorAria: 'Visual card editor',
    addSlideTitle: 'Add slide',
    addSlideLabel: '+ Slide',
    dupSlideTitle: 'Duplicate slide',
    dupSlideLabel: 'Copy',
    delSlideTitle: 'Delete slide',
    delSlideLabel: 'Delete',
    fieldEyebrowLabel: 'Eyebrow',
    fieldEyebrowPlaceholder: 'e.g. NEXT CRAFT · 01',
    fieldTitleLabel: 'Title',
    fieldTitlePlaceholder: 'Enter headline...',
    fieldSubtitleLabel: 'Subtitle',
    fieldSubtitlePlaceholder: 'Add a concise subtitle...',
    fieldBulletsLabel: 'Bullets (one per line)',
    fieldBulletsPlaceholder: '- First key point&#10;- Second data point',
    pageImageGroupAria: 'Page image',
    pageImageAddLabel: 'Add page image',
    coverBackgroundLabel: 'Use as cover background',
    fieldExtraLabel: 'Diagrams & quotes',
    fieldExtraPlaceholder: 'Edit charts, metrics, comparisons, or quotes on this slide...',
    sourceHeadLabel: 'Source (.deck.md)',
    snippetMetric: '+Metric',
    snippetMermaid: '+Mermaid',
    snippetCompare: '+Compare',
    snippetCode: '+Code',
    snippetQuote: '+Quote',
    snippetSlide: '+Slide',
    sourceHumanizeTitle: 'Clean common clichés',
    sourcePlaceholder: 'Write or paste your Markdown deck here…',
    charCountInit: '0 chars · 0 slides',
    draftSavedLocal: 'Draft saved in this browser',
    stageInfoAria: 'Work metadata',
    deckLoading: 'Loading work',
    localeAria: 'Locale',
    sourcesToggleLabel: 'Sources',
    previewIframeTitle: 'Work preview',
    workbarAria: 'Studio workbar',
    appearanceTitle: 'Appearance',
    appearanceOptions: [
      { value: 'system', label: 'System' },
      { value: 'light', label: 'Light' },
      { value: 'paper', label: 'Warm paper' },
      { value: 'dark', label: 'Dark' },
    ],
    workbarHint: 'Double-click a canvas heading to edit inline',
    dockToolbarAria: 'Slide navigation and zoom',
    prevSlideTitle: 'Previous slide (← / PageUp)',
    nextSlideTitle: 'Next slide (→ / PageDown)',
    zoomOutTitle: 'Zoom out',
    zoomResetTitle: 'Reset fit zoom',
    zoomResetAria: 'Fit zoom',
    zoomAutoLabel: 'Fit',
    zoomInTitle: 'Zoom in',
    viewModeAria: 'Show all slides',
    viewModeTitle: 'Toggle single slide vs grid',
    viewModeSingleLabel: 'Single view',
    fullscreenTitle: 'Fullscreen preview (F)',
    localAiDialogTitle: 'Continue in Local Studio',
    closeLabel: 'Close',
    localAiDialogLead:
      'Bring this draft into local Aimake Studio alongside Gemini App, Codex, Claude Code, or Grok Bot for deep research, native image generation, batch rendering, and multi-channel publishing.',
    downloadForAiButton: 'Download .deck.md source',
    desktopImportLink: 'Import in Desktop App ↗',
    localAiDialogCliPrefix: 'Run ',
    localAiDialogCliSuffix: ' in your terminal to launch local Studio, or drag in the downloaded draft.',
    templateDrawerAria: 'Design systems & template gallery',
    templateDrawerTitle: '36 Design Templates',
    templateSearchPlaceholder: 'Search 36 design systems & templates...',
    templateCategories: [
      { key: 'all', label: 'All (36)' },
      { key: '16:9', label: '16:9 Widescreen' },
      { key: '3:4', label: '3:4 Portrait' },
      { key: '4:5', label: '4:5 Carousel' },
      { key: '9:16', label: '9:16 Vertical' },
      { key: '1:1', label: '1:1 Square' },
    ],
    exportDrawerAria: 'Export & delivery',
    exportDrawerTitle: 'Export',
    exportWechatTitle: 'Copy Inline Rich Text (WeChat / Newsletter)',
    exportWechatDesc: 'Includes full inline visual styles for direct paste into rich-text editors',
    exportWechatBtn: 'Copy',
    exportPngTitle: 'Export Current Slide PNG',
    exportPngDesc: 'Generate a 2x resolution image matching canvas dimensions',
    exportPngLink: 'Download generated PNG',
    exportPngBtnAria: 'Export current slide PNG',
    exportPngBtn: 'Export',
    exportZipTitle: 'Download Full PNG Set',
    exportZipDesc: 'Package every slide in order into a ZIP archive',
    exportZipLink: 'Download generated ZIP',
    exportZipBtnAria: 'Download full PNG ZIP',
    exportZipBtn: 'Download ZIP',
    exportHtmlTitle: 'Download Standalone HTML',
    exportHtmlDesc: 'Single offline-ready file containing all slides and embedded media',
    exportHtmlBtnAria: 'Download standalone HTML',
    exportHtmlBtn: 'Download',
    exportPdfTitle: 'Print / Save as PDF Deck',
    exportPdfDesc: 'Lossless vector layout suited for email briefs and offline sharing',
    exportPdfBtn: 'Print',
    exportMdTitle: 'Download .deck.md Source',
    exportMdDesc: 'Plain local Markdown ready for batch CLI rendering',
    exportMdBtn: 'Download',
    sourcesDrawerTitle: 'Work Sources',
    closeSourcesAria: 'Close work sources',
    demoBarAria: 'Interactive live demo bar',
    demoBarLabel: 'Live Demo',
    demoSceneCafe: 'Cafe / Launch',
    demoScenePpt: 'Q4 Review',
    demoSceneEdu: 'Study Cards',
    demoSceneTech: 'Tech Brief',
    demoSkeletonBtn: 'Edit skeleton',
    demoStyleSwiss: 'Swiss Grid',
    demoStyleWarm: 'Warm Paper',
    demoStyleNeon: 'Neon Tech',
    demoByoaBtn: 'Write with my AI',
    demoBarCollapseAria: 'Collapse live demo bar',
    demoBarExpandAria: 'Expand live demo bar',
    byoaSectionTitle: 'Generate a BYOA Prompt Recipe in One Sentence',
    byoaTopicLabel: 'One-sentence topic',
    byoaTopicPlaceholder: 'e.g. Neighborhood sourdough bakery launch featuring fig loaf and pour-over coffee',
    byoaSceneLabel: 'Scenario & aspect',
    byoaPreviewLabel: 'Live prompt recipe (paste into ChatGPT / Claude / Cursor / Codex)',
    byoaCopyBtn: 'Copy AI Recipe',
    byoaCopiedBtn: 'Copied Recipe ✓',
    splitBannerPrompt: 'Long text detected. Split by paragraphs into multi-slide cards?',
    splitBannerApply: 'Split into Slides',
    splitBannerUndo: 'Undo Split',
  },
  'ja-JP': {
    htmlLang: 'ja-JP',
    pageTitle: 'Aimake Web プレイグラウンド · インストール不要スタジオ',
    pageDescription:
      'インストール不要で Aimake の 36 種類のデザインテンプレートと Markdown スライド生成をブラウザ上で即時体験できます。',
    toggleSidebarTitle: 'サンプル欄を開閉 (⌘\\)',
    toggleSidebarAria: 'サンプル欄を切り替え',
    brandAria: 'Aimake Studio ホーム',
    brandName: 'Aimake Studio',
    badgeText: '体験版',
    restoreDraft: '前回のドラフトを復元',
    viewSwitchAria: '表示切り替え',
    modePreviewTitle: '大画面プレビュー',
    modePreviewLabel: 'プレビュー',
    modeEditTitle: 'テキスト・原稿・画像を編集',
    modeEditLabel: '編集',
    openTemplatesAria: 'テンプレートを選択',
    openTemplatesLabel: 'テンプレート',
    aspectAria: 'アスペクト比',
    aspectOptions: [
      { value: 'auto', label: '自動比率', selected: true },
      { value: '3:4', label: '3:4 縦カード' },
      { value: '4:5', label: '4:5 カルーセル' },
      { value: '16:9', label: '16:9 ワイド' },
      { value: '9:16', label: '9:16 縦動画' },
      { value: '1:1', label: '1:1 正方形' },
    ],
    localAiTitle: 'ローカルスタジオと AI エージェントへ引き継ぐ',
    localAiLabel: 'ローカル版',
    openExportTitle: 'HTML・PNG・PDF・原稿を書き出す',
    openExportLabel: '書き出し',
    sampleSelectTitle: 'サンプル原稿を読み込む',
    templateSelectTitle: '36 種類のテンプレートを切り替え',
    sidebarAria: 'ワークスペースナビゲーション',
    recentNewsHeading: '直近 30 日',
    openDraftButton: '原稿を開く',
    editorModeAria: '編集モード',
    tabCardLabel: 'カード編集',
    tabSourceLabel: 'Markdown 原稿',
    humanizeTitle: '定型的な AI 表現を整える',
    humanizeLabel: '表現を整える',
    cardEditorAria: 'ビジュアルカード編集',
    addSlideTitle: 'スライドを追加',
    addSlideLabel: '+ 追加',
    dupSlideTitle: '現在のスライドを複製',
    dupSlideLabel: '複製',
    delSlideTitle: '現在のスライドを削除',
    delSlideLabel: '削除',
    fieldEyebrowLabel: 'セクションラベル',
    fieldEyebrowPlaceholder: '例：NEXT CRAFT · 01',
    fieldTitleLabel: 'タイトル',
    fieldTitlePlaceholder: '見出しを入力...',
    fieldSubtitleLabel: 'サブタイトル',
    fieldSubtitlePlaceholder: '補足の要点を入力...',
    fieldBulletsLabel: '本文（1行1項目）',
    fieldBulletsPlaceholder: '- ポイント 1&#10;- データ根拠 2',
    pageImageGroupAria: 'ページの画像',
    pageImageAddLabel: '画像を追加',
    coverBackgroundLabel: '表紙の背景に設定',
    fieldExtraLabel: '図解・引用ブロック',
    fieldExtraPlaceholder: '図解・指標・比較表・引用を編集...',
    sourceHeadLabel: '原稿 (.deck.md)',
    snippetMetric: '+指標',
    snippetMermaid: '+図解',
    snippetCompare: '+比較',
    snippetCode: '+コード',
    snippetQuote: '+引用',
    snippetSlide: '+ページ',
    sourceHumanizeTitle: '定型表現を整える',
    sourcePlaceholder: 'Markdown 原稿を入力または貼り付け…',
    charCountInit: '0 文字 · 0 ページ',
    draftSavedLocal: 'ドラフトはこのブラウザに保存されます',
    stageInfoAria: '作品情報',
    deckLoading: '作品を読み込み中',
    localeAria: '言語',
    sourcesToggleLabel: '出典',
    previewIframeTitle: '作品プレビュー',
    workbarAria: 'ツールバー',
    appearanceTitle: '外観',
    appearanceOptions: [
      { value: 'system', label: 'システム連動' },
      { value: 'light', label: 'ライト' },
      { value: 'paper', label: 'ペーパー' },
      { value: 'dark', label: 'ダーク' },
    ],
    workbarHint: 'キャンバスの見出しをダブルクリックして直接編集',
    dockToolbarAria: 'ページ移動とズーム',
    prevSlideTitle: '前のページ (← / PageUp)',
    nextSlideTitle: '次のページ (→ / PageDown)',
    zoomOutTitle: '縮小',
    zoomResetTitle: '自動フィットに戻す',
    zoomResetAria: '自動ズーム',
    zoomAutoLabel: '自動',
    zoomInTitle: '拡大',
    viewModeAria: '全ページ一覧',
    viewModeTitle: '単ページと一覧表示を切り替え',
    viewModeSingleLabel: '単ページ',
    fullscreenTitle: '全画面プレビュー (F)',
    localAiDialogTitle: 'ローカルスタジオで続きを制作',
    closeLabel: '閉じる',
    localAiDialogLead:
      '現在の原稿をローカルの Aimake Studio に持ち込み、Gemini App・Codex・Claude Code・Grok Bot と連携してリサーチから一括出力まで完結できます。',
    downloadForAiButton: '.deck.md 原稿をダウンロード',
    desktopImportLink: 'デスクトップ版で開く ↗',
    localAiDialogCliPrefix: 'ターミナルで ',
    localAiDialogCliSuffix: ' を実行してローカル版を起動するか、原稿をドラッグしてください。',
    templateDrawerAria: 'デザインテンプレートギャラリー',
    templateDrawerTitle: '36 種類のデザインテンプレート',
    templateSearchPlaceholder: '36 種類のテンプレートを検索...',
    templateCategories: [
      { key: 'all', label: 'すべて (36)' },
      { key: '16:9', label: '16:9 ワイド' },
      { key: '3:4', label: '3:4 縦カード' },
      { key: '4:5', label: '4:5 カルーセル' },
      { key: '9:16', label: '9:16 縦動画' },
      { key: '1:1', label: '1:1 正方形' },
    ],
    exportDrawerAria: '書き出しと納品',
    exportDrawerTitle: '書き出し',
    exportWechatTitle: 'インライン HTML リッチテキストをコピー',
    exportWechatDesc: 'スタイルをインライン化したままエディタへ貼り付け可能',
    exportWechatBtn: 'コピー',
    exportPngTitle: '現在のページを PNG 書き出し',
    exportPngDesc: 'キャンバス寸法の 2 倍解像度で PNG を生成',
    exportPngLink: '生成済み PNG をダウンロード',
    exportPngBtnAria: '現在のページを PNG 書き出し',
    exportPngBtn: '書き出し',
    exportZipTitle: '全ページ PNG を ZIP ダウンロード',
    exportZipDesc: '全スライドを番号順に ZIP パッケージ化',
    exportZipLink: '生成済み ZIP をダウンロード',
    exportZipBtnAria: '全ページ PNG を ZIP ダウンロード',
    exportZipBtn: 'ZIP 保存',
    exportHtmlTitle: 'スタンドアロン HTML を保存',
    exportHtmlDesc: '全ページと画像を 1 ファイルに収録しオフライン閲覧可能',
    exportHtmlBtnAria: 'HTML 作品を保存',
    exportHtmlBtn: '保存',
    exportPdfTitle: '印刷 / PDF として保存',
    exportPdfDesc: 'ベクター品質でそのまま印刷・共有可能',
    exportPdfBtn: '印刷',
    exportMdTitle: '.deck.md 原稿をダウンロード',
    exportMdDesc: 'ローカル保存して CLI から一括ビルド可能',
    exportMdBtn: '保存',
    sourcesDrawerTitle: '作品の出典',
    closeSourcesAria: '出典一覧を閉じる',
    demoBarAria: 'ライブデモ切り替えバー',
    demoBarLabel: 'ライブデモ',
    demoSceneCafe: 'カフェ・新作',
    demoScenePpt: '四半期報告',
    demoSceneEdu: '読書カード',
    demoSceneTech: 'テック図解',
    demoSkeletonBtn: '雛形を編集',
    demoStyleSwiss: 'スイス格子',
    demoStyleWarm: '暖色雑誌',
    demoStyleNeon: 'ネオンテック',
    demoByoaBtn: '自分のテーマでAI作成',
    demoBarCollapseAria: 'ライブデモバーを折りたたむ',
    demoBarExpandAria: 'ライブデモバーを展開',
    byoaSectionTitle: 'ひとことテーマで BYOA プロンプトを生成',
    byoaTopicLabel: 'ひとことテーマ',
    byoaTopicPlaceholder: '例：渋谷にオープンした天然酵母パンとハンドドリップ珈琲の紹介',
    byoaSceneLabel: 'シーンと比率',
    byoaPreviewLabel: '自動生成プロンプト（ChatGPT / Claude / Cursor / Codex に貼り付け）',
    byoaCopyBtn: 'AI レシピをコピー',
    byoaCopiedBtn: 'コピー完了 ✓',
    splitBannerPrompt: '長文を検出しました。段落ごとに複数スライドへ分割しますか？',
    splitBannerApply: '複数ページに分割',
    splitBannerUndo: '分割を元に戻す',
  },
  'ko-KR': {
    htmlLang: 'ko-KR',
    pageTitle: 'Aimake 웹 플레이그라운드 · 무설치 스튜디오',
    pageDescription:
      '설치 없이 브라우저에서 Aimake의 36종 디자인 템플릿과 Markdown 멀티모달 컴파일을 바로 체험하세요.',
    toggleSidebarTitle: '샘플 사이드바 열기/닫기 (⌘\\)',
    toggleSidebarAria: '샘플 사이드바 전환',
    brandAria: 'Aimake Studio 홈',
    brandName: 'Aimake Studio',
    badgeText: '체험관',
    restoreDraft: '이전 초안 복원',
    viewSwitchAria: '보기 전환',
    modePreviewTitle: '큰 캔버스 미리보기',
    modePreviewLabel: '미리보기',
    modeEditTitle: '텍스트·원고·이미지 편집',
    modeEditLabel: '편집',
    openTemplatesAria: '템플릿 선택',
    openTemplatesLabel: '템플릿',
    aspectAria: '화면 비율',
    aspectOptions: [
      { value: 'auto', label: '자동 비율', selected: true },
      { value: '3:4', label: '3:4 카드뉴스' },
      { value: '4:5', label: '4:5 캐러셀' },
      { value: '16:9', label: '16:9 와이드' },
      { value: '9:16', label: '9:16 세로형' },
      { value: '1:1', label: '1:1 정방형' },
    ],
    localAiTitle: '로컬 스튜디오 및 AI 에이전트로 이어가기',
    localAiLabel: '로컬 스튜디오',
    openExportTitle: '리치 텍스트, PNG, PDF 또는 원고 내보내기',
    openExportLabel: '내보내기',
    sampleSelectTitle: '샘플 원고 불러오기',
    templateSelectTitle: '36종 디자인 템플릿 전환',
    sidebarAria: '워크스페이스 탐색',
    recentNewsHeading: '최근 30일',
    openDraftButton: '원고 열기',
    editorModeAria: '편집 모드',
    tabCardLabel: '카드 편집',
    tabSourceLabel: 'Markdown 원고',
    humanizeTitle: '흔한 AI 상투어 정리',
    humanizeLabel: '문장 다듬기',
    cardEditorAria: '카드 시각 편집',
    addSlideTitle: '슬라이드 추가',
    addSlideLabel: '+ 추가',
    dupSlideTitle: '현재 슬라이드 복제',
    dupSlideLabel: '복제',
    delSlideTitle: '현재 슬라이드 삭제',
    delSlideLabel: '삭제',
    fieldEyebrowLabel: '섹션 태그',
    fieldEyebrowPlaceholder: '예: NEXT CRAFT · 01',
    fieldTitleLabel: '제목',
    fieldTitlePlaceholder: '핵심 제목을 입력하세요...',
    fieldSubtitleLabel: '부제목',
    fieldSubtitlePlaceholder: '핵심 요약을 덧붙이세요...',
    fieldBulletsLabel: '본문 (한 줄에 한 항목)',
    fieldBulletsPlaceholder: '- 첫 번째 근거&#10;- 두 번째 수치',
    pageImageGroupAria: '페이지 이미지',
    pageImageAddLabel: '이미지 추가',
    coverBackgroundLabel: '표지 배경으로 사용',
    fieldExtraLabel: '차트 및 인용구',
    fieldExtraPlaceholder: '도해, 지표, 비교, 인용 블록을 편집하세요...',
    sourceHeadLabel: '원고 (.deck.md)',
    snippetMetric: '+지표',
    snippetMermaid: '+도해',
    snippetCompare: '+비교',
    snippetCode: '+코드',
    snippetQuote: '+인용',
    snippetSlide: '+페이지',
    sourceHumanizeTitle: '상투어 정리',
    sourcePlaceholder: 'Markdown 원고를 작성하거나 붙여넣으세요…',
    charCountInit: '0자 · 0페이지',
    draftSavedLocal: '초안이 이 브라우저에 저장됩니다',
    stageInfoAria: '작품 정보',
    deckLoading: '작품 불러오는 중',
    localeAria: '언어',
    sourcesToggleLabel: '출처',
    previewIframeTitle: '작품 미리보기',
    workbarAria: '스튜디오 도구 모음',
    appearanceTitle: '화면 테마',
    appearanceOptions: [
      { value: 'system', label: '시스템 설정' },
      { value: 'light', label: '라이트' },
      { value: 'paper', label: '페이퍼' },
      { value: 'dark', label: '다크' },
    ],
    workbarHint: '캔버스 제목을 더블클릭해 바로 수정할 수 있습니다',
    dockToolbarAria: '페이지 이동 및 확대/축소',
    prevSlideTitle: '이전 페이지 (← / PageUp)',
    nextSlideTitle: '다음 페이지 (→ / PageDown)',
    zoomOutTitle: '축소',
    zoomResetTitle: '자동 맞춤으로 초기화',
    zoomResetAria: '자동 맞춤',
    zoomAutoLabel: '자동',
    zoomInTitle: '확대',
    viewModeAria: '전체 페이지 보기',
    viewModeTitle: '단일 페이지 / 전체 그리드 전환',
    viewModeSingleLabel: '단일 보기',
    fullscreenTitle: '전체 화면 (F)',
    localAiDialogTitle: '로컬 스튜디오에서 이어서 작업하기',
    closeLabel: '닫기',
    localAiDialogLead:
      '현재 원고를 로컬 Aimake Studio로 가져와 Gemini App, Codex, Claude Code, Grok Bot과 함께 리서치·일괄 렌더링·배포를 완성하세요.',
    downloadForAiButton: '.deck.md 원고 다운로드',
    desktopImportLink: '데스크톱 앱에서 가져오기 ↗',
    localAiDialogCliPrefix: '터미널에서 ',
    localAiDialogCliSuffix: ' 를 실행해 로컬 스튜디오를 열거나 다운로드한 원고를 끌어다 놓으세요.',
    templateDrawerAria: '디자인 템플릿 갤러리',
    templateDrawerTitle: '36종 디자인 템플릿',
    templateSearchPlaceholder: '36종 디자인 시스템과 템플릿 검색...',
    templateCategories: [
      { key: 'all', label: '전체 (36)' },
      { key: '16:9', label: '16:9 와이드' },
      { key: '3:4', label: '3:4 카드뉴스' },
      { key: '4:5', label: '4:5 캐러셀' },
      { key: '9:16', label: '9:16 세로형' },
      { key: '1:1', label: '1:1 정방형' },
    ],
    exportDrawerAria: '내보내기 및 전달',
    exportDrawerTitle: '내보내기',
    exportWechatTitle: '인라인 리치 텍스트 복사',
    exportWechatDesc: '인라인 스타일을 그대로 유지해 에디터에 바로 붙여넣기',
    exportWechatBtn: '복사',
    exportPngTitle: '현재 페이지 PNG 내보내기',
    exportPngDesc: '캔버스 비율 기준 2배 해상도 이미지 생성',
    exportPngLink: '생성된 PNG 다운로드',
    exportPngBtnAria: '현재 페이지 PNG 내보내기',
    exportPngBtn: '내보내기',
    exportZipTitle: '전체 PNG 세트 다운로드',
    exportZipDesc: '모든 페이지를 순서대로 ZIP 압축 저장',
    exportZipLink: '생성된 ZIP 다운로드',
    exportZipBtnAria: '전체 PNG ZIP 다운로드',
    exportZipBtn: 'ZIP 저장',
    exportHtmlTitle: '단독 HTML 파일 다운로드',
    exportHtmlDesc: '모든 페이지와 이미지를 한 파일에 담아 오프라인 열람 가능',
    exportHtmlBtnAria: 'HTML 작품 다운로드',
    exportHtmlBtn: '다운로드',
    exportPdfTitle: '인쇄 / PDF로 저장',
    exportPdfDesc: '무손실 벡터 레이아웃으로 브리핑 및 오프라인 공유에 적합',
    exportPdfBtn: '인쇄',
    exportMdTitle: '.deck.md 원고 다운로드',
    exportMdDesc: '로컬에 저장해 CLI로 일괄 컴파일 가능',
    exportMdBtn: '다운로드',
    sourcesDrawerTitle: '작품 출처',
    closeSourcesAria: '작품 출처 닫기',
    demoBarAria: '라이브 데모 빠른 전환 바',
    demoBarLabel: '라이브 데모',
    demoSceneCafe: '카페·신상',
    demoScenePpt: '분기 리포트',
    demoSceneEdu: '독서 카드',
    demoSceneTech: '테크 브리프',
    demoSkeletonBtn: '뼈대 편집',
    demoStyleSwiss: '스위스 그리드',
    demoStyleWarm: '웜 매거진',
    demoStyleNeon: '네온 테크',
    demoByoaBtn: '내 주제로 AI 작성',
    demoBarCollapseAria: '라이브 데모 바 접기',
    demoBarExpandAria: '라이브 데모 바 펼치기',
    byoaSectionTitle: '한 문장 주제로 BYOA 프롬프트 레시피 생성',
    byoaTopicLabel: '한 문장 주제',
    byoaTopicPlaceholder: '예: 성수동 사워도우 베이커리 신상 무화과 빵과 핸드드립 커피 소개',
    byoaSceneLabel: '장면 및 비율',
    byoaPreviewLabel: '실시간 프롬프트 레시피 (ChatGPT / Claude / Cursor / Codex에 붙여넣기)',
    byoaCopyBtn: 'AI 레시피 복사',
    byoaCopiedBtn: '레시피 복사됨 ✓',
    splitBannerPrompt: '긴 텍스트가 감지되었습니다. 문단별로 여러 장 카드로 나눌까요?',
    splitBannerApply: '여러 장으로 분할',
    splitBannerUndo: '분할 되돌리기',
  },
};

export function getPlaygroundCopy(locale: PlaygroundLocale = 'zh-CN'): PlaygroundUiCopy {
  return PLAYGROUND_I18N[locale] ?? PLAYGROUND_I18N['zh-CN'];
}
