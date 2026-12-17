# Aimake Studio 内容质量、视觉主旨与可复用素材手册

> 归档日期：2026-12-16 ｜ 适用版本：Aimake Studio `v2.2+`
> 用途：沉淀产品主旨、跨领域热点内容大纲、摄影艺术指导、封面合成工具与中间产物索引，确保未来每一期内容与宣传物料都可复现、可复用、零 AI 味。

---

## 1. 产品主旨（North Star）

1. **定位**：**BYOA（Bring Your Own Agent）时代的本地视觉编译器**。
   - 不绑单一模型、不建云端围墙；把 `Claude Code`、`Codex`、`Cursor`、`Windsurf`、`Antigravity`、`Gemini CLI`、`OpenCode`、`OpenClaw` 变成 Aimake 画布的操作员。
   - 官网入口用 **「复制一句 AI 指令」** 取代复杂 CLI 参数，让用户把自然语言粘贴进自己的 AI 工具，AI 自动启动 Aimake Studio、通过 MCP 实时改稿并导出成品。
2. **第一性原则（Dogfooding First）**：
   - 所有模板、封面、宣传视频和示例原稿都以「作者本人愿意直接公开发布到小红书、公众号、X 和演示场合」为唯一及格线。
   - **硬红线**：拒绝单行纯文字封面、拒绝发光蓝脑/赛博霓虹等 AI 塑料味视觉、拒绝「作品加载中」或空侧边栏等半成品截图。

---

## 2. 杂志级内容质量标准与大纲模板

### 2.1 跨领域选题矩阵（避免单一科技同质化）
每期官网精选（`src/samples/catalog.ts` -> `CURATED_TECH_SAMPLES`，30 天动态窗口）应覆盖至少 5 个以上真实世界领域：
- **消费与生活方式**（如 `news-craft-economy-2026`：真实手艺胜过流量）
- **机器人与前沿材料**（如 `news-glowing-robot-skin`：会发光的软体皮肤）
- **声学与工业设计**（如 `news-virgil-turntable`、`news-la-marzocco`）
- **建筑与空间**（如 `news-titlis-tower`：铁力士山顶新塔）
- **色彩与平面趋势**（如 `news-pantone-2027`：水漾青）
- **宏观与科技经济**（如 `news-ai-economy-2026`：4 组数据看懂年末 AI 行业）
- **航天与基础科学**（如 `news-cygnus-xl`：空间站的货单）

### 2.2 标准 4 页杂志图刊大纲（`xiaohongshu.deck.md`）
1. **P1 · `layout: cover`**：强视觉冲击实拍/中画幅胶片风底图 + 6–10 字短标题 + 12–18 字副标题钩子（底部 1/3 留暗部/干净空间给宋黑体排版）。
2. **P2 · `layout: bullets` / `metrics`**：3 条高密事实或 3 组硬数据，必须附 `cite: sources/fact-check.md#L...`。
3. **P3 · `layout: bullets`**：跨界延展、真实场景或反常识趋势拆解。
4. **P4 · `layout: quote`**：一句克制、有余味的编辑手记（拒绝鸡汤和营销腔）。

### 2.3 去 AI 味摄影艺术指导（复用 Prompt 模板）
- **镜头与质感**：Hasselblad / Leica 中画幅胶片质感、自然窗光或侧逆光、真实材质（洞石、胡桃木、火山岩、粗陶、拉丝铝、亚麻布）。
- **构图纪律**：画面底部 1/3（竖版 3:4）或左侧 1/2（横版 16:9）保持安静留白；**严禁在底图中生成任何文字、Logo 或水印**，文字统一交由 Aimake 排版或 `scripts/render-magazine-cover.py` 2x 超采样合成。

---

## 3. 可复用工具、素材与中间产物索引

### 3.1 封面一键合成脚本
使用原生 macOS `Songti.ttc` + `Hiragino Sans GB.ttc` + `Menlo.ttc` 2x 超采样输出与 `pantone-2027.webp` 同规格的杂志封面：

```bash
python3 scripts/render-magazine-cover.py \
  --mode portrait \
  --src examples/<folder>/assets/<photo>.jpg \
  --out assets/brand/showcase/<slug>.webp \
  --eyebrow "MM.DD 栏目名" \
  --title "6到10字主标题" \
  --subtitle "12到18字副标题钩子" \
  --footer "领域分类" \
  --accent "#c6a274"
```

### 3.2 已归档的高审美素材与原稿资产
| 资产类型 | 仓库路径 | 用途与复用方式 |
|---|---|---|
| 旗舰 Dogfooding 原稿 | `examples/dogfood-byoa-visual-compiler.deck.md` | 实测 `html / wechat / pptx` 一稿多出基准样本 |
| 消费与文化专题（12.16） | `examples/news-craft-economy-2026/` + `assets/brand/showcase/craft-economy-2026.webp` | Kinfolk 风格匠人工作台封面 + 事实核查 |
| 机器人材料专题（12.15） | `examples/news-glowing-robot-skin/` + `assets/brand/showcase/glowing-robot-skin.webp` | Nature/Wired 微距光纤软体机械爪封面 + 事实核查 |
| 声学工业设计专题（12.15） | `examples/news-virgil-turntable/` + `assets/brand/showcase/virgil-turntable.webp` | Wallpaper* 黑胶唱机静物封面 + 事实核查 |
| 宏观经济简报（12.12） | `examples/news-ai-economy-2026/` + `assets/brand/showcase/ai-economy-2026.webp` | FT Weekend 建筑光影 16:9 摄影封面 + 3 KPI 卡片 |
| 42.5 秒导演级宣传视频 | `~/Github/personal/promo-studio/products/aimake-studio/v6-calm-byoa/` | 分镜 `storyboard.json`、字幕 `subtitles.json`、高清画布资产与 1080p 成片 |
| CDN 待发布视频包 | `~/Github/personal/promo-studio/dist-cdn/videos/aimake-studio/v6-calm-byoa/` | `promo.mp4` (10.19 MB) + `poster.jpg` + `subtitles.vtt` |

### 3.3 42.5 秒宣传视频标准 6 幕结构（`v6-calm-byoa` 可复用蓝图）
1. `0.0–6.2s` **痛点开场**（`kinetic_hook`）：同一篇原稿，为什么要手动排五遍？
2. `6.2–14.2s` **真实画布编译**（`screenshot_stage` + 3 段镜头推拉与点击）：本地素材溯源 -> 3:4 暖阳杂志画报 -> AI 协作入口。
3. `14.2–21.5s` **AI 对话实时 Diff**（`screenshot_stage` + 手绘圈选）：展示内联 Diff、一键应用/撤回与无损写回 `.deck.md`。
4. `21.5–29.5s` **一稿五出交付抽屉**（`screenshot_stage` + 上下推进）：公众号 HTML / 3x PNG / PDF / PPTX + 60fps MP4 / 剪映草稿。
5. `29.5–35.5s` **跨比例双设备美学展示**（`dual_device`）：左 16:9 横版演讲画布 + 右 3:4 竖版手机杂志画报。
6. `35.5–42.5s` **主旨收尾**（`cta_close`）：你的创作，理应留在你本机 · `aimake.cc` · 复制一句 AI 指令即可启动。

---

## 4. 每次新增内容的上线自检清单
1. `sources/fact-check.md` 已附原始一手 URL 与发布日期（禁止编造数据）。
2. 底图无文字、无水印、无 AI 塑料光效；封面经 `render-magazine-cover.py` 合成并人工目检无裁切/无遮挡。
3. 在 `src/samples/catalog.ts` 注册后运行：
   - `pnpm typecheck && pnpm build && node dist/cli.js site build --out dist-site`
   - `pnpm audit:secrets`（必须 0 泄漏）
4. 涉及视频更新时，在 `~/Github/personal/promo-studio` 执行 `./promo preview` 逐帧目检 -> `./promo render` -> `./promo stage` -> `npx wrangler pages deploy`。
