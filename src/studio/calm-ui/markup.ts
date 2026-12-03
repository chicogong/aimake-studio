import { VIDEO_CAPTION_CONTROL } from './video-captions.js';
import { VIDEO_EDITOR_MARKUP } from './video-editor.js';
import { MARKET_RESOURCES_MARKUP } from './market-resources.js';
import { WORKSPACE_IMAGES_MARKUP } from './workspace-images.js';
import { lucideIcon } from './icons.js';

export const CALM_STUDIO_MARKUP = `
  <header class="topbar">
    <div class="topbar-left">
      <button class="icon-btn" id="btn-toggle-sidebar" aria-controls="workspace-sidebar" title="收起/展开工作区栏 (⌘\\)" aria-label="切换工作区栏">
        ${lucideIcon('panelLeft', 'ic ic-lg')}
      </button>

      <div class="workspace-tab-list" id="workspace-tabs-list" role="tablist" aria-label="已打开的工作区"></div>
      <button class="icon-btn workspace-menu-trigger" id="btn-workspace-switcher" aria-label="打开更多工作区" title="切换、打开或新建工作区" aria-haspopup="dialog" aria-controls="popover-workspace" aria-expanded="false">
        ${lucideIcon('chevronDown', 'ic ic-sm')}
      </button>
    </div>

    <nav class="loop-stepper" aria-label="作品视图">
      <button class="btn btn-ghost btn-sm loop-step" data-loop-step="author" disabled title="编辑作品 (⌘E)">编辑</button>
      <button class="btn btn-ghost btn-sm loop-step active" data-loop-step="stage" disabled aria-current="step" title="预览作品">预览</button>
    </nav>

    <div class="topbar-right">
      <button class="btn btn-ghost" id="btn-open-ai" aria-label="AI 协作" aria-controls="popover-ai" aria-expanded="false" title="选择本地 AI 工具或打开对话 (⌘J)">
        ${lucideIcon('workflow')}<span>AI 协作</span>
      </button>
      <button class="btn btn-primary loop-step" data-loop-step="deliver" disabled id="btn-open-export" aria-label="导出" title="导出作品">
        ${lucideIcon('upload')}<span>导出</span>
      </button>
    </div>
  </header>

  <!-- Main Workspace Shell -->
  <div class="shell-body" id="shell-body">
    <!-- Left Collapsible Workspace Rail -->
    <aside class="sidebar" id="workspace-sidebar" aria-label="工作区导航">
      <div class="sidebar-scroll">
        <div class="sidebar-shortcuts">
          <button class="nav-item" id="btn-sidebar-radar">${lucideIcon('flame', 'ic ic-sm')} 灵感雷达</button>
          <button class="nav-item" id="btn-open-gallery">${lucideIcon('layers', 'ic ic-sm')} 风格与同款</button>
          <button class="nav-item" id="btn-open-samples">${lucideIcon('layoutGrid', 'ic ic-sm')} 科技样稿</button>
        </div>

        <div class="nav-group">
          <div class="nav-group-head">
            <span>作品集 <span id="decks-count"></span></span>
            <div class="portfolio-controls">
              <select id="portfolio-category" aria-label="作品分类">
                <option value="all">全部</option>
                <option value="social">自媒体</option>
                <option value="tech">前沿科技</option>
                <option value="work">工作汇报</option>
                <option value="life">生活复盘</option>
              </select>
              <button type="button" class="icon-btn" id="btn-import-deck" title="导入原稿" aria-label="导入原稿">${lucideIcon('download', 'ic ic-sm')}</button>
              <button type="button" class="icon-btn" id="btn-new-deck" title="新建作品" aria-label="新建作品">${lucideIcon('plus', 'ic ic-sm')}</button>
            </div>
          </div>
          <div class="nav-list" id="deck-list"></div>
        </div>

        <div class="nav-group">
          <div class="nav-group-head">
            <button class="nav-group-link loop-step" data-loop-step="intake" title="阅读工作区素材与知识">素材与知识 <span id="sources-count">(0)</span></button>
            <button class="nav-add-btn" id="btn-add-source">
              <svg class="ic ic-sm" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M8 3.2v9.6M3.2 8h9.6"></path></svg>
              <span>采集</span>
            </button>
          </div>
          <div class="nav-list" id="source-list"></div>
        </div>

        <div class="nav-group">
          <div class="nav-group-head">
            <span>已导出成品 <span id="exports-count">(0)</span></span>
            <button class="nav-add-btn" id="btn-refresh-exports">刷新</button>
          </div>
          <div class="nav-list" id="export-list">
            <div class="nav-empty">正在查找已导出文件…</div>
          </div>
        </div>
      </div>

      <div class="sidebar-footer">
        <button class="sidebar-skills" id="btn-open-skills" aria-controls="drawer-plugins" title="插件">
          ${lucideIcon('layers', 'ic ic-sm')} 插件
        </button>
      </div>
    </aside>

    <div id="sidebar-scrim" class="sidebar-scrim" hidden aria-hidden="true"></div>

    <!-- Center 85%+ Calm Visual Stage -->
    <main class="stage-wrap">
      <div class="stage-status-bar" id="stage-status-bar" aria-label="画板状态">
        <span class="status-label" id="status-deck-name">作品加载中</span>
        <span class="status-detail" id="status-aspect-val"></span>
        <span class="status-detail" id="status-slide-text"></span>
        <button class="btn btn-ghost btn-xs" id="btn-toggle-context-drawer" title="查看作品引用 (⌘I)" aria-controls="context-drawer" aria-expanded="false">
          ${lucideIcon('quote', 'ic ic-sm')}
          <span id="context-moat-text">作品引用</span>
        </button>
        <span class="stage-sync-message" id="live-sync-banner" aria-live="polite">
          <span id="live-sync-text"></span>
        </span>
      </div>

      <section id="workspace-empty" aria-labelledby="workspace-empty-title" hidden>
        <h2 id="workspace-empty-title">从哪里开始？</h2>
        <div class="empty-workspace-actions">
          <button type="button" class="btn btn-primary" id="btn-empty-create" data-open-ai>自由创作</button>
          <button type="button" class="btn" id="btn-empty-intake">添加文字、链接或视频</button>
          <button type="button" class="btn" id="btn-empty-samples">用两条示例来源试做</button>
        </div>
      </section>
      <div class="stage-viewport">
        <iframe id="preview-frame" title="Aimake 实时视觉舞台"></iframe>
      </div>

      <!-- In-window source and citation details -->
      <aside class="drawer context-drawer workspace-view" id="context-drawer" aria-label="作品引用">
        <div class="context-drawer-header">
          <div class="context-drawer-title">
            <span>作品引用</span>
          </div>
          <button class="icon-btn" id="btn-close-context-drawer" title="关闭作品引用 (Esc)" aria-label="关闭作品引用">
            ${lucideIcon('x', 'ic ic-sm')}
          </button>
        </div>
        <div class="context-drawer-body">
          <div class="context-section">
            <div class="context-section-head">
              <span class="context-section-title">引用核验</span>
              <span class="context-detail" id="drawer-wiki-count"></span>
            </div>
            <div class="context-card-list" id="drawer-wiki-list"></div>
          </div>

          <div class="context-section">
            <div class="context-section-head">
              <span class="context-section-title">近期消息</span>
              <button class="btn btn-ghost btn-xs" id="drawer-btn-refresh-radar">更新雷达</button>
            </div>
            <div class="context-card-list" id="drawer-sources-list"></div>
          </div>

          <!-- Section 3: Multimodal Artifacts -->
          <div class="context-section">
            <div class="context-section-head">
              <span class="context-section-title">交付格式</span>
            </div>
            <div class="context-artifacts-grid" id="drawer-artifacts-list">
              <div class="artifact-tile"><span class="artifact-icon">📱</span><span class="artifact-name">小红书 3:4 卡片</span></div>
              <div class="artifact-tile"><span class="artifact-icon">📄</span><span class="artifact-name">微信排版富文本</span></div>
              <div class="artifact-tile"><span class="artifact-icon">📊</span><span class="artifact-name">可编辑 PPTX</span></div>
              <div class="artifact-tile"><span class="artifact-icon">📑</span><span class="artifact-name">矢量高清 PDF</span></div>
              <div class="artifact-tile"><span class="artifact-icon">🎬</span><span class="artifact-name">60fps 动效短视频</span></div>
            </div>
          </div>
        </div>
      </aside>

      <!-- In-window delivery view -->
      <section class="drawer workspace-view radar-drawer" id="drawer-radar" role="region" aria-labelledby="radar-title">
        <header class="radar-heading">
          <h2 id="radar-title" tabindex="-1">灵感雷达</h2>
          <span class="radar-range">近 30 天<span id="radar-total-badge"></span></span>
          <button class="radar-back" type="button" data-close-drawer>${lucideIcon('chevronLeft', 'ic ic-sm')} 返回作品</button>
        </header>
        <div id="gallery-panel-radar" class="radar-panel">
          <div class="radar-toolbar" aria-label="新闻筛选">
            <select id="radar-category-chips" aria-label="新闻类型">
              <option data-radar-cat="all" value="all">全部新闻</option>
              <option data-radar-cat="real-discussion" value="real-discussion">社区讨论</option>
              <option data-radar-cat="dev" value="dev">开源项目</option>
              <option data-radar-cat="x" value="x">X 帖文</option>
            </select>
            <select id="radar-language" aria-label="推荐语言">
              <option value="zh-CN">中文优先</option>
              <option value="all">全部语言</option>
            </select>
            <div class="radar-update">
              <span id="radar-status" role="status"></span>
              <button class="radar-refresh" type="button" id="btn-refresh-radar" aria-label="刷新新闻">${lucideIcon('rotateCcw', 'ic ic-sm')} 刷新</button>
            </div>
          </div>
          <div class="radar-feed" id="gallery-radar-grid" role="list" aria-label="近期新闻"></div>
        </div>
      </section>

      <section class="drawer workspace-view" id="drawer-export" aria-label="交付">
        <div class="drawer-head">
          <div>
            <h3 class="drawer-title">交付</h3>
            <p class="drawer-sub">选择要导出的格式，生成后可以在这里预览。</p>
          </div>
          <button class="icon-btn" data-close-drawer aria-label="关闭">
            <svg class="ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"></path></svg>
          </button>
        </div>
        <div class="drawer-body delivery-layout">
          <div class="delivery-formats">
            <section class="delivery-section" aria-labelledby="export-document-title">
              <div class="delivery-section-head">
                <h4 id="export-document-title">图片和文档</h4>
                <span class="delivery-note" id="export-doctor-badge">检查导出环境…</span>
              </div>
              <div class="export-grid">
                <button class="btn btn-primary" id="btn-export-png">PNG 高清图组</button>
                <button class="btn" id="btn-export-html">离线 HTML</button>
                <button class="btn" id="btn-export-pdf">PDF</button>
                <button class="btn" id="btn-export-pptx">可编辑 PPTX</button>
                <button class="btn" id="btn-export-wechat">复制公众号富文本</button>
              </div>
            </section>

            <section class="delivery-section" aria-labelledby="export-video-title">
              <h4 id="export-video-title">视频与配音</h4>
              <div class="export-grid">
                <button class="btn" id="btn-export-mp4">静音 MP4</button>
                <button class="btn" id="btn-export-mp4-narrated" aria-describedby="system-voice-status" disabled>MP4 · 配音与字幕</button>
                <button class="btn" id="btn-export-wav" aria-describedby="system-voice-status" disabled>配音 WAV 与字幕</button>
              </div>
              <p class="delivery-note" id="system-voice-status" role="status">检查系统声音…</p>
              <details class="delivery-options">
                <summary>视频参数</summary>
                <div class="export-grid">
                  <label for="export-fps">帧率
                    <select id="export-fps" class="search-input">
                      <option value="24">24 fps</option>
                      <option value="30">30 fps</option>
                      <option value="60">60 fps</option>
                    </select>
                  </label>
                  <label for="export-sps">每页时长（秒）
                    <input id="export-sps" type="number" min="1" max="15" value="2" class="search-input" />
                  </label>
                </div>
              </details>
            </section>

            <section class="delivery-section" aria-labelledby="delivery-social-title">
              <h4 id="delivery-social-title">社交媒体</h4>
              <a class="btn btn-sm" id="btn-compose-x" href="https://x.com/intent/tweet" target="_blank" rel="noopener noreferrer">在 X 撰写</a>
            </section>

            <details class="delivery-section delivery-capcut">
              <summary>剪映 / CapCut 草稿</summary>
              <p class="delivery-note" id="capcut-install-badge">检查剪映…</p>
              <div class="export-grid">
                <button class="btn" id="btn-export-capcut-folder">导出草稿文件夹</button>
                <button class="btn" id="btn-export-capcut-inject">写入剪映草稿箱</button>
              </div>
            </details>
          </div>

          <section class="delivery-preview" aria-labelledby="export-preview-title">
            <div class="delivery-section-head">
              <h4 id="export-preview-title">成品预览</h4>
              <button class="btn btn-sm" id="btn-compound-wiki">存入知识库</button>
            </div>
            <details class="delivery-options">
              <summary>写给下一期的编辑手记</summary>
              <textarea id="creative-memory-note" class="chat-input-textarea" maxlength="1000" aria-label="编辑手记" placeholder="下一期想沿用的排版、取舍或待查的问题"></textarea>
            </details>
            <div id="export-preview-stage" class="media-preview-box" aria-live="polite">
              <p class="delivery-empty">导出后会在这里看到文件。也可以从左侧打开已有成品。</p>
            </div>
          </section>
        </div>
      </section>

      ${VIDEO_EDITOR_MARKUP}

      <!-- In-window library, intake, and source editing -->
      <section class="drawer workspace-view" id="drawer-plugins" role="region" aria-labelledby="plugins-title">
        <div class="drawer-head">
          <h2 class="drawer-title" id="plugins-title" tabindex="-1">插件</h2>
          <button class="btn btn-ghost btn-sm" type="button" data-close-drawer>${lucideIcon('chevronLeft', 'ic ic-sm')} 返回作品</button>
        </div>
        <div class="drawer-body plugin-body">
          <div class="segmented-tabs" aria-label="插件类型">
            <button type="button" class="seg-tab active" data-plugin-view="skills" aria-pressed="true">创作技能</button>
            <button type="button" class="seg-tab" data-plugin-view="hosts" aria-pressed="false">AI 工具接入</button>
          </div>
          <div id="plugins-skills-panel">
            <div class="plugin-section-head"><p>当前工作区的技能可供 AI 工具按需读取。</p><button class="btn btn-sm" id="btn-resync-skills">同步技能</button></div>
            <div id="skills-inspector-list"></div>
          </div>
          <div id="plugins-hosts-panel" hidden>
            <p class="plugin-description">将 Aimake 的 MCP 服务接入工具，在新会话中打开并信任这个工作区。</p>
            <div id="plugin-host-list"></div>
            <details class="plugin-details"><summary>其他支持 MCP 的工具</summary><p>在工具的 MCP 设置中添加以下 stdio 服务。</p><pre id="plugin-mcp-config"></pre></details>
          </div>
          <p id="plugin-feedback" role="status"></p>
        </div>
      </section>
      <section class="drawer workspace-view" id="drawer-polish" aria-label="素材与作品工具">
        <div class="drawer-head">
          <div>
            <h3 class="drawer-title" id="polish-drawer-title">素材与作品工具</h3>
            <p class="drawer-sub" id="polish-drawer-sub" hidden></p>
          </div>
          <button class="icon-btn" data-close-drawer aria-label="关闭">
            <svg class="ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"></path></svg>
          </button>
        </div>
        <div class="drawer-body">
          <div class="workspace-tabs" role="group" aria-label="资料与编辑工具">
            <button class="workspace-tab" data-polish-tab="wiki">阅读资料</button>
            <button class="workspace-tab" data-polish-tab="images">图片素材</button>
            <button class="workspace-tab" data-polish-tab="intake">添加素材</button>
            <button class="workspace-tab" data-polish-tab="source">源码编辑器 (⌘E)</button>
            <button class="workspace-tab active" data-polish-tab="humanize">文字精修</button>
          </div>

          ${WORKSPACE_IMAGES_MARKUP}
          <div id="polish-panel-humanize">
            <div class="section-block">
              <h4>文字检查</h4>
              <p>检查套话和重复表达。</p>
              <div style="display:flex;gap:8px;">
                <button class="btn" id="btn-humanize-audit">检查文字</button>
                <button class="btn btn-primary" id="btn-humanize-apply">应用润色</button>
              </div>
              <div id="humanize-result" style="margin-top:10px;font-size:12px;color:var(--ink-secondary);line-height:1.55;"></div>
            </div>
          </div>

          <form id="polish-panel-example" class="section-block" style="display:none">
            <label class="field-label" for="example-draft-title">作品标题</label>
            <input class="search-input" id="example-draft-title" value="一颗红点，怎么称出黑洞的质量？" required maxlength="120" />
            <article class="section-block" data-example-source>
              <h4>先找出红点</h4>
              <p>Euclid 的近红外图像中，这个遥远的类星体显现为一个小红点。天文学家随后用韦布望远镜取得光谱。</p>
              <a href="https://www.esa.int/media/about-us/directorates/science/euclid/euclid-s-image-of-farthest-quasar" target="_blank" rel="noopener noreferrer">ESA 观测图与说明</a>
            </article>
            <article class="section-block" data-example-source>
              <h4>再从谱线估算质量</h4>
              <p>研究者用氢的 Hβ 宽发射线和连续谱光度估算，黑洞质量约为太阳的 3.6 亿倍。经验标定也会带来误差。</p>
              <a href="https://arxiv.org/html/2611.31385v1#S4.E2" target="_blank" rel="noopener noreferrer">Wolf 等研究论文 · 公式 2</a>
            </article>
            <button class="btn btn-primary" id="btn-example-draft" type="submit">用这两条来源生成草稿</button>
          </form>

          <div id="polish-panel-intake" style="display:none;">
            <div class="section-block">
              <h4>添加素材</h4>
              <p>粘贴正文，或拖入 Markdown 和文本文件。</p>
              <label class="field-label" for="intake-title">素材标题</label>
              <input class="search-input" id="intake-title" placeholder="例如：2026 Q3 用户访谈纪要" />
              <label class="field-label" for="intake-source-url">来源链接（可选）</label>
              <input class="search-input" id="intake-source-url" placeholder="https://…" />
              <label class="field-label" for="intake-content">素材正文</label>
              <textarea class="textarea-clean" id="intake-content" placeholder="粘贴原始正文、关键数据或想法碎片…"></textarea>
              <span class="muted" id="intake-draft-status" aria-live="polite"></span>
              <div style="margin-top:10px;display:flex;justify-content:flex-end;gap:8px;">
                <button class="btn" id="btn-intake-to-deck" title="以当前素材为事实依据一键生成幻灯片草稿">生成作品草稿</button>
                <button class="btn btn-primary" id="btn-submit-intake">保存素材</button>
              </div>
            </div>
            <details class="section-block video-intake">
              <summary>导入视频并粗剪</summary>
              <p>选一段原片，或粘贴可下载的视频直链。已有字幕可直接使用，无字幕时调用本地语音识别。</p>
              <div id="video-existing-field" hidden>
                <label class="field-label" for="video-existing-source">工作区已导入原片</label>
                <select class="search-input" id="video-existing-source"><option value="">选择原片…</option></select>
                <details class="delivery-options" id="video-existing-preview" hidden><summary>预览所选原片</summary>
                  <video controls playsinline preload="metadata" aria-label="所选原片"></video>
                  <small role="status"></small>
                </details>
              </div>
              <label class="field-label" for="video-source-file">视频文件</label>
              <input type="file" id="video-source-file" accept=".mp4,.mov,.m4v,.webm,.mkv,.avi">
              <label class="field-label" for="video-source-url">或输入视频直链</label>
              <input class="search-input" type="url" id="video-source-url" placeholder="https://…/video.mp4">
              <label class="field-label" for="video-subtitle-file">外挂字幕（可选）</label>
              <input type="file" id="video-subtitle-file" accept=".srt,.vtt">
              <label class="field-label" for="video-language">无字幕时的语音识别语言</label>
              <select class="search-input" id="video-language">
                <option value="auto">自动识别</option><option value="zh">中文</option><option value="en">英语</option>
                <option value="ja">日语</option><option value="ko">韩语</option><option value="es">西班牙语</option>
                <option value="fr">法语</option><option value="de">德语</option>
              </select>
              <div><button type="button" class="btn" id="btn-video-cut">生成粗剪</button> <button type="button" class="btn btn-ghost" id="btn-video-cancel" hidden>取消处理</button></div>
              <details class="delivery-options" id="video-tools"><summary>检查本机视频工具</summary><p class="delivery-note" id="video-tools-status" role="status"></p></details>
              <p id="video-cut-status" role="status" aria-live="polite"></p>
              <div id="video-cut-results" hidden>
                <video controls playsinline preload="metadata" id="video-cut-player" aria-label="粗剪预览"></video>
                ${VIDEO_CAPTION_CONTROL}
                <button type="button" class="btn btn-primary" id="video-cut-open-editor">编辑字幕与片段</button>
                <div class="video-cut-files"><a id="video-cut-download" download>下载粗剪</a><a id="video-cut-captions" download>成片字幕</a><a id="video-cut-transcript" download>原片转录</a><a id="video-cut-edit-list" download>可编辑剪辑表</a></div>
              </div>
            </details>
          </div>

          <div id="polish-panel-source" style="display:none;">
            <textarea class="code-editor" id="markdown-editor" aria-label="Markdown 源码" spellcheck="false"></textarea>
            <div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;">
              <div>
                <button class="btn" id="btn-markdown-undo" title="撤回（⌘Z / Ctrl+Z）">撤回</button>
                <button class="btn" id="btn-markdown-redo" title="重做（⇧⌘Z / Ctrl+Y）">重做</button>
                <button class="btn" id="btn-import-cover">插入封面图</button>
                <input type="file" id="cover-image-file" accept=".jpg,.jpeg,.png,.webp" hidden />
              </div>
              <span id="markdown-draft-status" class="muted" aria-live="polite"></span>
              <button class="btn btn-primary" id="btn-save-source">保存源码</button>
            </div>
            <p style="font-size:11.5px;color:var(--ink-muted);">把光标放在封面页的空行，或选中旧图片引用来替换。可选择 JPEG、PNG 或 WebP。</p>
          </div>

          <div id="polish-panel-wiki" style="display:none;">
            <div class="wiki-actions"><button type="button" class="btn btn-sm" id="btn-new-wiki-note" aria-expanded="false" aria-controls="new-wiki-note">${lucideIcon('plus')} 从模板建笔记</button><button type="button" class="btn btn-sm" id="btn-organize-wiki" data-open-ai>${lucideIcon('workflow')} 用 AI 整理知识库</button></div>
            <form id="new-wiki-note" class="wiki-note-form" hidden>
              <label for="wiki-note-type">笔记模板</label><select id="wiki-note-type" class="form-select"></select>
              <p class="muted" id="wiki-note-purpose"></p>
              <label for="wiki-note-title">笔记标题</label><input id="wiki-note-title" class="text-input" required maxlength="100" placeholder="例如：补给飞船如何抵达空间站？">
              <label for="wiki-note-body">笔记正文</label><textarea id="wiki-note-body" class="text-input" required rows="8" spellcheck="false"></textarea>
              <div class="wiki-note-controls"><button class="btn btn-primary btn-sm" type="submit">创建笔记</button><button class="btn btn-ghost btn-sm" type="button" id="btn-hide-note">收起</button><span role="status" id="wiki-note-status"></span></div>
            </form>
            <article class="source-reader" aria-label="资料预览">
              <button type="button" class="btn btn-ghost btn-xs" id="btn-source-back" hidden>返回上一份资料</button>
              <div class="source-reader-path" id="source-reader-path"></div>
              <button type="button" class="btn btn-ghost btn-xs" id="btn-edit-note" hidden>编辑笔记</button>
              <form id="edit-wiki-note" class="wiki-note-form" hidden>
                <label for="edit-note-body">编辑 Markdown 正文</label><textarea id="edit-note-body" required rows="12" spellcheck="false"></textarea>
                <div class="wiki-note-controls"><button type="submit" class="btn btn-primary btn-sm">保存笔记</button><button type="button" class="btn btn-ghost btn-sm" id="btn-cancel-note-edit">取消编辑</button><span role="status" id="edit-note-status"></span></div>
              </form>
              <blockquote id="source-citation-excerpt" hidden></blockquote>
              <div id="source-reader-content" aria-live="polite">从左侧选择 Markdown 或文本资料。</div>
            </article>
            <details class="source-reader-inspection" id="wiki-inspection">
              <summary>引用校验</summary>
              <div id="wiki-summary-box" style="font-size:12px;color:var(--ink-secondary);line-height:1.6;">正在读取工作区知识库…</div>
              <div style="margin-top:10px;display:flex;gap:8px;">
                <button class="btn btn-sm" id="btn-wiki-refresh">刷新校验</button>
                <button class="btn btn-sm" id="btn-wiki-visuals">导出知识导图 (Canvas/Mermaid)</button>
              </div>
            </details>
          </div>
        </div>
      </section>

      <section class="settings-page" id="studio-settings" aria-labelledby="settings-title" hidden>
        <header class="settings-header">
          <h2 id="settings-title">设置</h2>
          <button id="btn-close-settings" class="btn" type="button">返回工作台</button>
        </header>
        <div class="settings-layout">
          <nav class="settings-nav" aria-label="设置分类">
            <span>应用</span>
            <button data-settings-tab="general" aria-controls="settings-general" aria-current="true">外观与快捷键</button>
            <button data-settings-tab="tools" aria-controls="settings-tools">创作工具</button>
            <button data-settings-tab="delivery" aria-controls="settings-delivery">交付偏好</button>
            <span>当前工作区</span>
            <button data-settings-tab="profile" aria-controls="settings-profile">作者资料</button>
            <button data-settings-tab="workspace" aria-controls="settings-workspace">工作区</button>
            <button data-settings-tab="models" aria-controls="settings-models">模型</button>
            <button data-settings-tab="sources" aria-controls="settings-sources">素材与订阅</button>
          </nav>
          <div class="settings-content">
            <section id="settings-general" data-settings-panel="general" aria-labelledby="settings-general-title">
              <h3 id="settings-general-title">外观与快捷键</h3>
              <div class="settings-group">
    <fieldset>
      <legend>外观</legend>
      <label><input type="radio" name="studio-appearance" value="light" />浅色</label>
      <label><input type="radio" name="studio-appearance" value="paper" />暖纸色</label>
      <label><input type="radio" name="studio-appearance" value="dark" />深色</label>
      <label><input type="radio" name="studio-appearance" value="system" />跟随系统</label>
    </fieldset>
              </div>
              <section class="settings-group">
                <h4>快捷键</h4>
                <dl class="settings-shortcuts">
                  <div><dt>打开设置</dt><dd><kbd>⌘ ,</kbd></dd></div>
                  <div><dt>命令面板</dt><dd><kbd>⌘ K</kbd></dd></div>
                  <div><dt>Markdown 源码</dt><dd><kbd>⌘ E</kbd></dd></div>
                  <div><dt>分镜助手</dt><dd><kbd>⌘ J</kbd></dd></div>
                </dl>
              </section>
            </section>
            <section id="settings-tools" data-settings-panel="tools" aria-labelledby="settings-tools-title" hidden>
              <h3 id="settings-tools-title">创作工具</h3>
              <div class="settings-group">
                <h4>默认终端</h4>
    <div class="terminal-strip" id="terminal-picker-strip" aria-label="选择偏好的终端"></div>
              </div>
            </section>
            <section id="settings-delivery" data-settings-panel="delivery" aria-labelledby="settings-delivery-title" hidden>
              <h3 id="settings-delivery-title">交付偏好</h3>
              <div class="settings-group">
                <h4>视频默认参数</h4>
                <div class="settings-fields">
                  <label>帧率<select id="settings-video-fps" class="search-input">
                    <option value="24">24 fps</option><option value="30">30 fps</option><option value="60">60 fps</option>
                  </select></label>
                  <label>每页时长（秒）<input id="settings-video-seconds" class="search-input" type="number" value="2" min="1" max="15" /></label>
                </div>
              </div>
              <div class="settings-group">
                <h4>当前工作区的输出目录</h4>
                <p class="settings-path" id="settings-export-path"></p>
              </div>
            </section>
            <section id="settings-profile" data-settings-panel="profile" aria-labelledby="settings-profile-title" hidden>
              <h3 id="settings-profile-title">作者资料</h3>
              <p class="settings-description">这个工作区新建的作品会使用此署名。</p>
              <form id="author-form" class="settings-group author-form">
                <div class="author-photo-row">
                  <span class="author-monogram" id="author-preview" aria-hidden="true"></span>
                  <button class="btn btn-sm" type="button" id="btn-author-image">选择头像</button>
                  <button class="btn btn-ghost btn-sm" type="button" id="btn-clear-avatar" hidden>移除照片</button>
                  <input type="file" id="author-photo-file" accept="image/png,image/jpeg,image/webp" hidden>
                </div>
                <label>署名<input id="author-name" class="search-input" maxlength="80" required autocomplete="off"></label>
                <label>作者标识<input id="author-handle" class="search-input" maxlength="80" required spellcheck="false" autocomplete="off"></label>
                <div><button class="btn btn-primary" id="btn-save-author" type="submit">保存资料</button></div>
                <p class="settings-description" role="status" id="author-result"></p>
              </form>
            </section>
            <section id="settings-workspace" data-settings-panel="workspace" aria-labelledby="settings-workspace-title" hidden>
              <h3 id="settings-workspace-title">工作区</h3>
              <div class="settings-group">
                <h4 id="settings-workspace-name"></h4>
                <p class="settings-path" id="settings-workspace-path"></p>
              </div>
              <div class="settings-group">
                <h4>插件</h4>
                <button class="btn btn-sm" id="btn-settings-skills">管理工作区插件</button>
              </div>
            </section>
            <section id="settings-models" data-settings-panel="models" aria-labelledby="settings-models-title" hidden>
              <h3 id="settings-models-title">模型</h3>
              <p class="settings-description">连接仅用于当前工作区。</p>
      <div class="settings-form" id="chat-settings-box">
        <div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;color:var(--ink-secondary);font-weight:600;">
          <span>OpenAI 兼容模型</span>
          <span id="cfg-ai-status" style="font-size:10.5px;color:var(--ink-muted);">未配置</span>
        </div>
        <div class="chat-preset-row" id="chat-preset-row">
          <button type="button" class="chat-preset-pill" data-ai-preset="deepseek">DeepSeek</button>
          <button type="button" class="chat-preset-pill" data-ai-preset="hunyuan">腾讯混元</button>
          <button type="button" class="chat-preset-pill" data-ai-preset="openai">OpenAI</button>
          <button type="button" class="chat-preset-pill" data-ai-preset="ollama">Ollama 本地</button>
        </div>
        <div class="chat-cfg-row">
          <label>API 地址<input class="chat-cfg-input" id="cfg-ai-baseurl" placeholder="https://api.deepseek.com/v1" /></label>
          <label>模型名<input class="chat-cfg-input" id="cfg-ai-model" placeholder="模型 ID" /></label>
        </div>
        <label>API Key<input class="chat-cfg-input" id="cfg-ai-apikey" type="password" placeholder="本地模型可留空" /></label>
        <div class="chat-cfg-actions">
          <button type="button" class="btn btn-xs btn-ghost" id="btn-clear-ai-cfg">清除 Key</button>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-xs btn-primary" id="btn-save-ai-cfg">保存并启用</button>
          </div>
        </div>
      </div>
            </section>
            <section id="settings-sources" data-settings-panel="sources" aria-labelledby="settings-sources-title" hidden>
              <h3 id="settings-sources-title">素材与订阅</h3>
              <div class="settings-group">
                <label>雷达语言<select id="settings-radar-language" class="search-input">
                  <option value="zh-CN">中文优先</option><option value="all">全部语言</option>
                </select></label>
              </div>
              <div class="settings-group">
                <h4>工作区订阅</h4>
                <p class="settings-description">工坊打开时会定时检查。关闭工坊后也要采集并整理？在工作区终端运行 <code>aimake watch start --ai</code>，可用 <code>aimake watch stop</code> 停用。</p>
                <div id="settings-feed-list" aria-live="polite"></div>
                <form id="settings-feed-form" class="settings-fields">
                  <label>名称<input id="settings-feed-name" class="search-input" placeholder="例如：科技新闻" /></label>
                  <label>RSS 或 Atom 地址<input id="settings-feed-url" class="search-input" type="url" required /></label>
                  <label>检查间隔（分钟）<input id="settings-feed-interval" class="search-input" type="number" min="5" value="30" required /></label>
                  <button class="btn btn-primary" type="submit">添加订阅</button>
                </form>
              </div>
            </section>
          </div>
        </div>
      </section>

    </main>

    <!-- Right Collapsible AI Chat Co-Pilot Drawer ("1+1" Real AI + CLI) -->
    <aside class="chat-panel collapsed" id="chat-panel" aria-label="分镜助手与改稿面板">
      <div class="chat-panel-head">
        <div class="chat-title-group">
          ${lucideIcon('pencil', 'ic ic-sm')}
          <span class="chat-title-text" id="chat-title-text">分镜助手</span>
          <span class="chat-slide-badge" id="chat-active-slide-badge">当前页 01</span>
        </div>
        <div style="display:flex;align-items:center;gap:4px;">
          <button class="icon-btn" id="btn-chat-settings" title="模型 API 与本机 CLI 设置" aria-label="模型设置">
            ${lucideIcon('settings', 'ic ic-sm')}
          </button>
          <button class="icon-btn" id="btn-chat-clear" title="清空对话历史" aria-label="清空对话">
            ${lucideIcon('trash', 'ic ic-sm')}
          </button>
          <button class="icon-btn" id="btn-close-chat" title="收起对话面板 (⌘J)" aria-label="收起面板">
            ${lucideIcon('x', 'ic ic-sm')}
          </button>
        </div>
      </div>

      <!-- Quick Action Pills Strip (wrapped cleanly with Lucide icons, never clipped) -->
      <div class="chat-pills-strip" id="chat-quick-pills">
        <button class="chat-action-chip" data-chat-intent="extract_quote">${lucideIcon('quote', 'ic ic-sm')} 提炼金句卡片</button>
        <button class="chat-action-chip" data-chat-intent="bento_style">${lucideIcon('layoutGrid', 'ic ic-sm')} 转为 Bento 风格</button>
        <button class="chat-action-chip" data-chat-intent="presentation_outline">${lucideIcon('listOrdered', 'ic ic-sm')} 生成演讲大纲</button>
        <button class="chat-action-chip" data-chat-intent="bilingual_translate">${lucideIcon('globe', 'ic ic-sm')} 翻译为双语</button>
        <button class="chat-action-chip" data-chat-intent="humanize">${lucideIcon('wand', 'ic ic-sm')} 去 AI 味</button>
        <button class="chat-action-chip" data-chat-intent="speech_notes">${lucideIcon('mic', 'ic ic-sm')} 口播逐字稿</button>
        <button class="chat-action-chip" data-chat-intent="insert_block">${lucideIcon('barChart', 'ic ic-sm')} 对比/指标</button>
        <button class="chat-action-chip" data-chat-intent="expand_slide">${lucideIcon('plus', 'ic ic-sm')} 扩充本页</button>
        <button class="chat-action-chip" data-chat-intent="add_slide">${lucideIcon('filePlus', 'ic ic-sm')} 新增幻灯片</button>
      </div>

      <!-- Message History Thread -->
      <div class="chat-messages-wrap" id="chat-messages-list">
        <div class="chat-msg ai">
          <strong>Aimake 对话创作副驾驶</strong>
          <p style="margin:4px 0 0;color:var(--ink-secondary);">
            支持 <strong>OpenAI 兼容 API</strong>（设置 → 模型）或自动调用本机 <strong>CodeBuddy / Claude / OpenCode / Codex / AGY</strong>。查看改稿差异并确认后写入作品，应用后可还原。
          </p>
        </div>
      </div>

      <!-- Input Area with Engine Selector -->
      <div class="chat-input-area">
        <label id="chat-memory-label" hidden>参考往期作品
          <select id="chat-memory" class="chat-mode-select"><option value="">仅使用当前稿</option></select>
        </label>
        <textarea class="chat-input-textarea" id="chat-input" placeholder="输入创作指令（例如：把这页改成三栏对比 / 翻译成英文 / 根据需求新增一页）…" rows="2"></textarea>
        <div class="chat-input-controls">
          <select class="chat-mode-select" id="chat-mode-selector" title="选择 AI 执行引擎">
            <option value="auto">自动选择（API / 本机 CLI）</option>
            <option value="offline">离线快捷工具（去AI味 / 骨架）</option>
          </select>
          <button class="btn btn-primary btn-sm" id="btn-chat-send">
            <span>发送</span>
            ${lucideIcon('send', 'ic ic-sm')}
          </button>
        </div>
      </div>
    </aside>
  </div>

  <footer class="studio-bottom-bar" aria-label="工作台底栏">
    <nav class="studio-identity" aria-label="个人与偏好">
      <button type="button" class="author-trigger" id="btn-author-profile" aria-label="作者资料" title="当前工作区的作者资料" aria-controls="settings-profile">
        <span class="author-monogram" id="studio-avatar" aria-hidden="true"></span>
        <span id="studio-author-name" aria-hidden="true">作者资料</span>
      </button>
      <button type="button" class="icon-btn" id="btn-open-settings" aria-label="设置" title="设置（⌘,）" aria-controls="studio-settings" aria-expanded="false">
        ${lucideIcon('settings')}
      </button>
    </nav>
      <div class="stage-dock" role="toolbar" aria-label="舞台快捷栏">
        <!-- 群组 1: 页码导航与快捷页面操作 -->
        <div class="slide-nav-group" role="group" aria-label="幻灯片导航与页面管理">
          <button class="icon-btn" id="btn-prev-slide" title="上一页 (← / PageUp)" aria-label="上一页">
            ${lucideIcon('chevronLeft', 'ic ic-sm')}
          </button>
          <div class="slide-pills-wrap">
            <div class="slide-pills" id="slide-pills"></div>
          </div>
          <button class="icon-btn" id="btn-next-slide" title="下一页 (→ / Space / PageDown)" aria-label="下一页">
            ${lucideIcon('chevronRight', 'ic ic-sm')}
          </button>
          <div class="slide-quick-actions" role="group" aria-label="页面增删复制">
            <button class="icon-btn" id="btn-add-slide" title="在当前页后新增一页 (+)" aria-label="新增页">
              ${lucideIcon('plus', 'ic ic-sm')}
            </button>
            <button class="icon-btn" id="btn-dup-slide" title="复制当前页" aria-label="复制页">
              ${lucideIcon('copy', 'ic ic-sm')}
            </button>
            <button class="icon-btn dock-icon-btn-danger" id="btn-del-slide" title="删除当前页" aria-label="删除页">
              ${lucideIcon('trash', 'ic ic-sm')}
            </button>
          </div>
        </div>

        <div class="dock-divider" aria-hidden="true"></div>

        <button class="btn btn-ghost btn-xs" id="btn-dock-aspect" title="切换画幅比例（16:9, 9:16, 3:4, 1:1, 4:5）">
          <svg class="ic ic-sm" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="3.5" width="11" height="9" rx="2"/></svg>
          <span id="active-aspect-label">16:9</span>
          ${lucideIcon('chevronDown', 'ic ic-sm')}
        </button>

        <!-- 群组 3: 模板快速切换触发器 -->
        <button class="btn btn-ghost btn-xs" id="btn-dock-style" title="快速切换 36 套视觉风格或一键做同款">
          ${lucideIcon('layers', 'ic ic-sm')}
          <span id="active-style-label">瑞士网格</span>
          ${lucideIcon('chevronDown', 'ic ic-sm')}
        </button>

        <div class="dock-divider" aria-hidden="true"></div>

        <!-- 群组 4: 自适应缩放与全屏演示 -->
        <button class="btn btn-ghost btn-xs" id="btn-dock-zoom" title="切换自适应缩放 / 100% 原比例">自适应</button>
        <button class="icon-btn" id="btn-dock-fullscreen" title="全屏演示模式 (F)" aria-label="全屏演示">
          ${lucideIcon('maximize', 'ic ic-sm')}
        </button>

        <div class="dock-divider" aria-hidden="true"></div>

        <button class="btn btn-ghost btn-xs" aria-pressed="false" id="btn-toggle-chat" title="展开/收起分镜助手 (⌘J)">
          ${lucideIcon('pencil', 'ic ic-sm')}
          <span>分镜助手</span>
        </button>

        <!-- 群组 6: 命令面板 (⌘K) -->
        <button class="btn btn-ghost btn-xs" id="btn-open-cmdk" title="打开命令面板 (⌘K)">⌘K</button>

        <!-- Secondary preserved elements in DOM for keyboard shortcuts and event listeners -->
        <div class="dock-actions-secondary" style="display:none;" aria-hidden="true">
          <button class="btn btn-ghost btn-xs" id="btn-quick-copy-wechat" title="一键复制微信公众号富文本，直粘后台">
            ${lucideIcon('copy', 'ic ic-sm')}
            <span>复制公众号</span>
          </button>
          <button class="btn btn-ghost btn-xs" id="btn-dock-locale" title="切换作品排版语言">
            <span id="active-locale-label">中文</span>
            ${lucideIcon('chevronDown', 'ic ic-sm')}
          </button>
          <button class="btn btn-ghost btn-xs" id="btn-open-polish" title="去 AI 味精修、素材入库与源码编辑">微调</button>
        </div>
      </div>
  </footer>

  <!-- Popover 1: Workspace Switcher -->
  <div class="popover" id="popover-workspace" tabindex="-1" role="dialog" aria-label="切换工作区">
    <input type="search" class="search-input" id="workspace-filter" aria-label="查找工作区" placeholder="按名称或路径查找工作区" autocomplete="off" />
    <div class="workspace-menu-folders">
      <section aria-label="已打开" id="opened-workspace-group">
        <div class="popover-section-title">已打开</div>
        <div id="opened-workspace-list"></div>
      </section>
      <section aria-label="最近打开" id="recent-workspace-group">
        <div class="popover-section-title">最近打开</div>
        <div id="recent-workspace-list"></div>
      </section>
      <div class="nav-empty" id="workspace-no-match" hidden>没有匹配的工作区</div>
    </div>
    <div class="workspace-menu-actions">
      <button class="btn btn-ghost btn-sm" id="btn-open-folder-workspace">打开文件夹…</button>
      <button class="btn btn-ghost btn-sm" id="btn-create-workspace-modal">${lucideIcon('plus', 'ic ic-sm')} 新建工作区</button>
    </div>
  </div>

  <div class="popover ai-popover" id="popover-ai" role="region" aria-label="AI 协作">
    <div class="ai-launch-heading"><strong id="ai-launch-heading">AI 协作</strong><button class="btn btn-ghost btn-sm" id="btn-popover-open-chat">在工坊内对话</button></div>
    <label class="ai-launch-field"><span id="ai-goal-label">任务说明</span><textarea class="search-input" id="ai-custom-goal" rows="3" placeholder="告诉 AI 你想完成什么"></textarea></label>
    <label class="ai-launch-field">本地 AI 工具<select class="search-input" id="ai-host"></select></label>
    <label class="ai-launch-field">创作任务<select class="search-input" id="ai-recipe"></select></label>
    <div class="ai-launch-actions">
      <button class="btn btn-primary" id="btn-launch-agent">打开工具</button>
      <button class="btn btn-sm" id="btn-copy-ready-cmd">复制终端命令</button>
      <button class="btn btn-ghost btn-sm" id="btn-copy-ai-prompt">复制任务</button>
    </div>
    <label class="ai-launch-field" id="ai-handoff-field" hidden><span id="ai-handoff-label"></span><textarea class="search-input" id="ai-handoff-text" rows="4" readonly></textarea></label>
    <p id="ai-handoff-status" role="status"></p>
    <button class="btn btn-ghost btn-sm" id="btn-launcher-settings">工具设置</button>
  </div>

  <!-- Popover 3: Custom Locale Picker (No Ugly Native Select!) -->
  <div class="popover" id="popover-locale" style="top:auto; bottom:68px; left:50%; transform:translateX(-50%); min-width:168px; padding:6px;">
    <button class="nav-item" data-pick-locale="zh-CN"><span class="nav-item-title">简体中文</span><span class="nav-item-sub">zh-CN</span></button>
    <button class="nav-item" data-pick-locale="en"><span class="nav-item-title">English</span><span class="nav-item-sub">EN</span></button>
    <button class="nav-item" data-pick-locale="ja"><span class="nav-item-title">日本語</span><span class="nav-item-sub">JA</span></button>
    <button class="nav-item" data-pick-locale="ko"><span class="nav-item-title">한국어</span><span class="nav-item-sub">KO</span></button>
  </div>

  <!-- Popover 4: Aspect Ratio Switcher -->
  <div class="popover" id="popover-aspect" style="top:auto; bottom:68px; left:50%; transform:translateX(-50%); min-width:190px; padding:6px;">
    <div class="popover-section-title">选择画幅比例</div>
    <button class="nav-item" data-pick-aspect="16:9"><span class="nav-item-title">16:9 · 宽屏 PPT / 发布会</span></button>
    <button class="nav-item" data-pick-aspect="3:4"><span class="nav-item-title">3:4 · 小红书 / 知识卡</span></button>
    <button class="nav-item" data-pick-aspect="9:16"><span class="nav-item-title">9:16 · 竖屏短视频 / Reels</span></button>
    <button class="nav-item" data-pick-aspect="1:1"><span class="nav-item-title">1:1 · 正方形海报 / 摘要</span></button>
    <button class="nav-item" data-pick-aspect="4:5"><span class="nav-item-title">4:5 · 社交长图 / 资讯</span></button>
  </div>

  <!-- Drawer Backdrop -->
  <div class="drawer-backdrop" id="drawer-backdrop"></div>

  <!-- Drawer 1: 36-Template Visual Gallery + 2026 Trending Works + 7 Industry Packs -->
  <section class="drawer wide" id="drawer-gallery" aria-label="视觉风格画廊与设计系统">
    <div class="drawer-head">
      <div>
        <h3 class="drawer-title" id="gallery-title">风格与模板</h3>
      </div>
      <div style="display:flex;align-items:center;gap:12px;">
        <button class="icon-btn" data-close-drawer aria-label="关闭" title="关闭画廊 (ESC)">
          <svg class="ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"></path></svg>
        </button>
      </div>
    </div>
    <div class="drawer-body">
      <div class="segmented-tabs" id="gallery-mode-tabs">
        <button class="seg-tab active" data-gallery-tab="templates" aria-pressed="true">全部模板（<span id="gallery-total-badge">36</span>）</button>
        <button class="seg-tab" data-gallery-tab="samples" aria-pressed="false">科技样稿</button>
        <button class="seg-tab" data-gallery-tab="resources" aria-pressed="false">素材与组件</button>
        <button class="seg-tab" data-gallery-tab="packs" aria-pressed="false">行业套件（<span id="packs-total-badge">7</span>）</button>
      </div>

      <!-- Tab 1: All 36 Visual Templates -->
      <div id="gallery-panel-templates">
        <div class="filter-bar">
          <input class="search-input" id="gallery-search" placeholder="搜索风格关键词（如：苹果便当盒、黄黑大字报、备忘录、莫兰迪、液态玻璃、Risograph、PPT、短视频）…" />
          <div class="chip-row" id="gallery-category-chips">
            <button class="filter-chip active" data-cat="">全部</button>
            <button class="filter-chip" data-cat="xiaohongshu">小红书爆款</button>
            <button class="filter-chip" data-cat="presentation">发布会 / PPT</button>
            <button class="filter-chip" data-cat="wechat">公众号长文</button>
            <button class="filter-chip" data-cat="short-video">竖屏短视频</button>
            <button class="filter-chip" data-cat="linkedin">欧美 / 孔版海报</button>
            <button class="filter-chip" data-cat="education">教育备课</button>
            <button class="filter-chip" data-cat="zukai">日本图解</button>
            <button class="filter-chip" data-cat="cardnews">韩国卡片</button>
          </div>
        </div>
        <div class="gallery-grid" id="gallery-template-grid"></div>
      </div>

      <div id="gallery-panel-samples" style="display:none;">
        <div class="gallery-grid" id="gallery-samples-grid"></div>
      </div>

      ${MARKET_RESOURCES_MARKUP}

      <!-- Industry Packs -->
      <div id="gallery-panel-packs" style="display:none;">
        <div class="pack-strip" id="gallery-pack-strip"></div>
      </div>

    </div>
  </section>

  <!-- Modal 1: Command Palette (⌘K) -->
  <div class="modal-backdrop" id="modal-cmdk" role="dialog" aria-modal="true" aria-label="快捷命令面板">
    <div class="cmdk-box">
      <input class="cmdk-input" id="cmdk-input" placeholder="输入命令、切换风格、调整外观或打开功能…" autocomplete="off" />
      <div class="cmdk-list" id="cmdk-list"></div>
    </div>
  </div>

  <div class="modal-backdrop" id="modal-import-deck" role="dialog" aria-modal="true" aria-labelledby="title-import-deck">
    <div class="dialog-box">
      <div class="drawer-head">
        <h3 class="drawer-title" id="title-import-deck">导入原稿</h3>
        <button type="button" class="icon-btn" data-close-modal aria-label="关闭">${lucideIcon('x')}</button>
      </div>
      <div class="drawer-body">
        <p>选择下载的 <code>.deck.md</code> 文件。导入后，在当前工作区继续编辑或请 AI 改稿。</p>
        <input type="file" id="import-deck-file" accept=".md,.markdown" hidden>
        <button type="button" class="btn btn-primary" id="btn-choose-import-deck">选择 Markdown 原稿</button>
        <button type="button" class="btn" id="btn-import-video-instead">导入视频并粗剪</button>
        <input type="file" id="import-deck-folder" webkitdirectory multiple hidden>
        <button type="button" class="btn" id="btn-import-deck-folder" hidden>选择原稿所在文件夹</button>
        <button type="button" class="btn" id="btn-import-without-sources" hidden>跳过缺少的出处</button>
        <p id="import-deck-status" role="status"></p>
      </div>
    </div>
  </div>

  <!-- Modal 2: Custom New Deck Modal (Zero window.prompt!) -->
  <div class="modal-backdrop" id="modal-new-deck" role="dialog" aria-modal="true" aria-labelledby="title-new-deck">
    <form class="dialog-box" id="new-deck-form">
      <div class="drawer-head">
        <div>
          <h3 class="drawer-title" id="title-new-deck">新建创作作品</h3>
          <p class="drawer-sub">选一个顺手的起步风格，马上在舞台上直接微调与大纲推演</p>
        </div>
        <button type="button" class="icon-btn" data-close-modal aria-label="关闭">
          <svg class="ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"></path></svg>
        </button>
      </div>
      <div class="drawer-body">
        <label class="field-label" for="new-deck-title">作品标题</label>
        <input class="search-input" id="new-deck-title" placeholder="例如：2026 个人创作者工作流全拆解" />

        <label class="field-label">起步视觉风格</label>
        <div class="preset-grid" id="new-deck-style-grid">
          <button type="button" class="preset-option active" data-new-tpl="xhs-bold-headline">
            <strong>小红书 · 黄黑大字报 (3:4)</strong>
            <span>高点击爆款封面与干货卡片</span>
          </button>
          <button type="button" class="preset-option" data-new-tpl="apple-bento-launch">
            <strong>苹果发布会 · 便当盒 (16:9)</strong>
            <span>产品发布与可编辑 PPTX 演示</span>
          </button>
          <button type="button" class="preset-option" data-new-tpl="xhs-apple-notes">
            <strong>苹果备忘录 · 真诚手记 (3:4)</strong>
            <span>极高完读率的自然手记质感</span>
          </button>
          <button type="button" class="preset-option" data-new-tpl="wechat-deep-report">
            <strong>公众号 · 深度科技研报 (3:4)</strong>
            <span>深蓝金抬头专业深度长文</span>
          </button>
          <button type="button" class="preset-option" data-new-tpl="poster-risograph">
            <strong>Risograph 孔版印刷海报 (4:5)</strong>
            <span>复古双色印刷潮流视觉海报</span>
          </button>
          <button type="button" class="preset-option" data-new-tpl="video-podcast-wave">
            <strong>播客金句声波短片 (9:16)</strong>
            <span>自带声波视觉与竖屏安全字幕区</span>
          </button>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">
          <button type="button" class="btn" data-close-modal>取消</button>
          <button type="submit" class="btn btn-primary" id="btn-confirm-new-deck">立即创建并打开舞台</button>
        </div>
      </div>
    </form>
  </div>

  <!-- Modal 3: Create Workspace Dialog -->
  <div class="modal-backdrop" id="modal-new-workspace" role="dialog" aria-modal="true" aria-labelledby="title-new-workspace">
    <div class="dialog-box">
      <div class="drawer-head">
        <div>
          <h3 class="drawer-title" id="title-new-workspace">新建工作区</h3>
          <p class="drawer-sub">稿件、素材和创作设置将保存在同一个文件夹。</p>
        </div>
        <button class="icon-btn" data-close-modal aria-label="关闭">
          <svg class="ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"></path></svg>
        </button>
      </div>
      <div class="drawer-body">
        <label class="field-label" for="new-ws-name">工作区名称</label>
        <input class="search-input" id="new-ws-name" placeholder="例如：2026 新品发布会全案" />

        <label class="field-label" for="new-ws-dir">文件夹路径（可选）</label>
        <div style="display:flex;gap:6px;">
          <input class="search-input" id="new-ws-dir" placeholder="自动在当前工作区同级创建文件夹" />
          <button class="btn" id="btn-pick-new-ws-dir">选择…</button>
        </div>

        <label class="field-label" for="scenario-preset-grid">默认创作场景</label>
        <select class="search-input" id="scenario-preset-grid">
          <option value="creator-growth">创作专栏</option><option value="product-launch">产品发布</option>
          <option value="executive-ppt">工作汇报</option><option value="educator-course">课程教研</option>
        </select>
        <div class="workspace-seed">
          <div><strong>科技图刊</strong><p>2026 年 11 月存档。两期带图作品、原始资料、知识笔记和离线成品。</p></div>
          <button class="btn btn-sm" id="btn-create-journal">使用此示例</button>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">
          <button class="btn" data-close-modal>取消</button>
          <button class="btn btn-primary" id="btn-confirm-new-workspace">创建空白工作区</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Modal 4: Custom Open Local Workspace Dialog (Zero window.prompt!) -->
  <div class="modal-backdrop" id="modal-open-workspace" role="dialog" aria-modal="true" aria-labelledby="title-open-workspace">
    <div class="dialog-box">
      <div class="drawer-head">
        <div>
          <h3 class="drawer-title" id="title-open-workspace">打开工作区文件夹</h3>
          <p class="drawer-sub">选择已有文件夹。首次打开时，Aimake 会在其中保存工作区设置。</p>
        </div>
        <button class="icon-btn" data-close-modal aria-label="关闭">
          <svg class="ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"></path></svg>
        </button>
      </div>
      <div class="drawer-body">
        <label class="field-label" for="open-ws-dir">工作区文件夹路径</label>
        <div style="display:flex;gap:6px;">
          <input class="search-input" id="open-ws-dir" placeholder="~/AimakeWorkspaces/my-creator-space" />
          <button class="btn" id="btn-pick-open-ws-dir">浏览…</button>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;">
          <button class="btn" data-close-modal>取消</button>
          <button class="btn btn-primary" id="btn-confirm-open-workspace">打开工作区</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Drag & Drop File Intake Glass Overlay -->
  <div class="drop-overlay" id="drop-overlay">
    <div class="drop-card">
      <strong>松开即可存入当前工作区素材箱</strong>
      <span>支持 Markdown / TXT / 文本笔记，自动保存到 sources/ 并沉淀为知识卡片</span>
    </div>
  </div>

  <div id="toast" role="status" aria-live="polite"></div>
`;
