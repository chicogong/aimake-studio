# 让 AI 帮你把 Aimake Studio 配好（开源通用指南）

[English](./AI_SETUP_GUIDE.md)

这是一份**零全局污染、工作区隔离、可复制即用**的 Aimake Studio（`v2.3+`）初始化与日常协作指南。你可以自己照着配，也可以直接把第 1 节的提示词复制给 Claude Code、Codex、Cursor、Gemini CLI、OpenCode 或其他本地编程助手，让它替你自动配好。

---

## 1. 直接复制给 AI 的零点击启动提示词（推荐）

无需提前安装或打开桌面端，直接把下面这段零占位符提示词发给任意本地 AI：

> 帮我安装 Aimake Studio（`npm install -g aimake-studio@latest`），运行 `aimake onboard --locale zh-CN --json`（保持工作区隔离、不要污染用户主目录），打开生成的 `previewHtmlPath` 给我预览审查，并用 3 句话告诉我以后如何直接发文件或想法让你帮我创作和交付。

`aimake onboard` 会一次性幂等完成：初始化 `~/aimake-workspace`、建立 `.claude/skills -> ../.agents/skills` 单源软链、安装并核验 3 个核心 BYOA 技能、生成便携 `.aimake/v3-brands.json`，并离线编译 `exports/first-preview.html` 首稿预览。

### 进阶：自定义路径 + 只读挂载已有内容仓

如果你已经有一批博客、书稿或视频仓库，把 `<工作区目录>` 和 `<已有内容目录列表>` 换成你的路径再发给 AI：

> 请帮我以「工作区隔离、零全局污染」的方式配置 Aimake Studio：
>
> 1. 先运行 `aimake --version` 和 `aimake doctor`，确认 Node.js（>=22）、渲染浏览器、FFmpeg 和 37 套模板就绪。除非我明确要求，否则不要运行 `aimake init --apply` 往我的用户主目录写入全局软链。
> 2. 运行 `aimake workspace init <工作区目录> --name "<品牌名>" --scenario creator-growth --locale zh-CN --no-claude` 初始化主创作工作区（保留已有 `AGENTS.md` 与 `.gitignore`）。
> 3. 以 `.agents/skills/` 作为唯一技能真源，并建立 1 条软链 `.claude/skills -> ../.agents/skills`，让 Claude Code 复用同一份技能、不存双份副本。
> 4. 仅按需安装 3 个核心 BYOA 技能（加 `--no-claude`）：`aimake-evidence-brief`、`aimake-channel-adapt`、`aimake-lesson-review`，然后运行 `aimake skill verify -w <工作区目录> --strict` 校验一致性。
> 5. 对 `<已有内容目录列表>` 中的每个博客、书稿、文档或视频仓库，先执行 `aimake source scan <目录> -w <工作区目录> --dry-run --json` 预演，再用 `aimake source attach <目录> -w <工作区目录> --read-only --project <项目名> --access-tier local_agent --label "<显示名>"` 只读挂载。严禁挂载私人隐私笔记库或含密钥的目录。
> 6. 在 `<工作区目录>/.aimake/v3-brands.json` 中配置 `socialWorksDir` 与 `ledgerPath`（使用 `~/` 或相对路径），确认 `.gitignore` 忽略本机运行态缓存与生成索引（`.aimake/device-source-map.json`、`.aimake/sources-index.json`、`.aimake/studio-runtime.json`、`.aimake/feed-history/`、`.aimake/works/`、`.aimake/workspace-manifest.json`、`exports/`、`publish-bundles/`），最后向我汇报核验结果。

---

## 2. 推荐目录布局：1 个主工作区 + 只读挂载原仓库

不要把混杂着多个代码仓的大根目录直接设为 Aimake 工作区，也不要把原仓库复制到工作区里。推荐结构如下：

```text
my-creator-workspace/                # 建议用私有 Git 仓管理文本、简报、稿件与台账
├── .agents/skills/                  # 唯一技能真源（不污染全局 ~/）
├── .claude/skills -> ../.agents/skills
├── .aimake/
│   ├── workspace.json               # [入库] 工作区配置
│   ├── brand-kit.json               # [入库] 品牌语气与常用模板
│   ├── v3-brands.json               # [入库] 作者信息、socialWorksDir 与 ledgerPath
│   ├── skill-manifest.json          # [入库] 预设技能哈希
│   └── skills.lock.json             # [入库] BYOA 技能 SHA-256 锁文件
├── sources/                         # 单篇导入或抓取的参考素材
├── wiki/                            # 可复用常青知识卡
├── briefs/                          # 动笔前的创作简报
├── decks/                           # 可直接排版的 .deck.md 原稿
├── social-works/                    # 多平台作品包与统一 ledger.jsonl
└── exports/ publish-bundles/        # [忽略] 导出成品与本地交付包
```

原本的博客、书稿、文档和视频仓库继续待在原位置，以**只读方式**挂载进 `/v3 资料库`——零复制、零改写原件。

---

## 3. 三层 Skill 怎么选、怎么装

| 层级 | 安装位置 | 默认建议 | 作用 |
| --- | --- | --- | --- |
| **全局 `aimake` 技能**（1 个） | `~/.*/skills/aimake` | **不装**（旧式全局软链） | 仅当你希望在任意无关目录都加载 Aimake 时再运行 `aimake init --apply` |
| **工作区预设技能**（7 个） | `<ws>/.agents/skills/` | **启用**（`7/7 synced`） | 闭环流水线：`pilot` / `intake` / `wiki-synth` / `brief-architect` / `deck-composer` / `humanizer` / `deliver-narrator` |
| **BYOA 按需技能**（6 个） | `<ws>/.agents/skills/` + `skills.lock.json` | **按需先装 2–3 个** | 控制面任务包：`evidence-brief` / `channel-adapt` / `lesson-review` / `book-continuity` / `release-story` / `editorial-review` |

常用命令：

```bash
aimake schema --json                                                # 查看 9 大资源域契约与 Envelope v1
aimake skill list -w <ws>                                           # 同时查看 BYOA 与预设技能状态
aimake skill install aimake-editorial-review --no-claude -w <ws>    # 按需安装（保持单源）
aimake skill verify -w <ws> --strict                                # 检查缺失或本地改动
aimake skill rollback aimake-editorial-review -w <ws>               # 安全卸载/回滚
aimake workspace skills <ws> --sync                                 # 更新预设技能（保留本地修改）
```

---

## 4. `.aimake/v3-brands.json` 最小配置模板

注意文件名是 **`.aimake/v3-brands.json`**（不是 `brands.json`）：

```json
{
  "creator": {
    "name": "你的署名",
    "handle": "@yourhandle",
    "defaultLocale": "zh-CN",
    "socialAccounts": {}
  },
  "products": [],
  "contentSources": ["~/path/to/my-creator-workspace/social-works"],
  "socialWorksDir": "~/path/to/my-creator-workspace/social-works",
  "ledgerPath": "~/path/to/my-creator-workspace/social-works/ledger.jsonl",
  "updatedAt": "2026-12-23T00:00:00.000Z"
}
```

---

## 5. Git 跟踪与忽略边界

| 建议提交进 Git | 保持本地忽略（`workspace init` 已自动配置） |
| --- | --- |
| `AGENTS.md`、`CLAUDE.md`、`.gitignore` | `.aimake/device-source-map.json`、`.aimake/sources-index.json` |
| `.agents/skills/`、`.claude/skills` | `.aimake/studio-runtime.json`、`.aimake/last-opened-deck.txt` |
| `.aimake/workspace.json`、`brand-kit.json`、`v3-brands.json`、`skill-manifest.json`、`skills.lock.json` | `.aimake/feed-history/`、`.aimake/feed-scheduler.json`、`.aimake/works/`、`.aimake/workspace-manifest.json`、`.aimake/kb-index.json`、`.aimake/kb-handoff-packs/` |
| `sources/`、`wiki/`、`briefs/`、`decks/`、`social-works/`（含 `ledger.jsonl`） | `exports/`、`publish-bundles/`、大体积音视频文件 |

---

## 6. 日常使用与排障小贴士

1. **启动方式**：
   - CLI / 浏览器：`aimake studio --workspace <ws>`
   - macOS 桌面端：`open -a /Applications/Aimake.app --args --workspace <ws>`
   - 若使用本地 ad-hoc 签名的 macOS Preview 包，将工作区放在 `~/Documents/` 下会触发系统「文稿文件夹」TCC 权限提示；放在普通用户子目录（如 `~/workspace/creator-hub`）可免弹窗直开。
2. **标准创作闭环**：
   - 在 `/v3 资料库` 检索只读原件 → 点击「基于此稿创作」生成衍生稿 → 编辑并过红线预检 → 在 `/` 舞台导出 PNG / 公众号 HTML / PDF / PPTX / MP4 / 剪映草稿 → 记录上线回执 → 导入 T+24h / 7d / 30d 快照沉淀经验卡。
3. **可选任务账本回流**（默认只做预览，不自动写入）：
   ```bash
   aimake analytics feedback --workdeck-dir ./.workdeck --json          # 仅预览
   aimake analytics feedback --workdeck-dir ./.workdeck --apply --json  # 确认后写入
   ```
4. **开工前一键自检**：
   ```bash
   aimake doctor
   aimake work list -w <ws> --json
   aimake skill verify -w <ws> --strict
   ```
