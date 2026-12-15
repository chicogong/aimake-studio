# Aimake Studio · 研发与代码交付标准工作流规范 (`DEVELOPMENT_WORKFLOW.zh-CN.md`)

> **适用范围**：人类核心贡献者与自主协作 Agent（Antigravity、Claude Code、Codex、Cursor、OpenCode 等）  
> **配套文档**：[`DEVELOPMENT_WORKFLOW.md`](./DEVELOPMENT_WORKFLOW.md)（英文原版）· [`AGENTS.md`](../../AGENTS.md) · [`CONTRIBUTING.md`](../../CONTRIBUTING.md) · [`BACKLOG_AND_AGENT_TASKS.md`](../BACKLOG_AND_AGENT_TASKS.md)

---

## 1. 研发协同与基础设施概览

Aimake Studio 采用标准的主干单线性（Single Linear History）与自动化看板流转机制，研发链路各环节与工具映射如下：

| 工具 / 渠道 | 核心职责 | 地址 / 规范指引 |
| :--- | :--- | :--- |
| **GitHub Issues** | 功能提案、Bug 报告、模板征集、任务认领 | [GitHub Issues](https://github.com/chicogong/aimake-studio/issues) |
| **Project 看板** | 自动化敏捷看板（Todo → In Progress → In Review → Done） | [Aimake 看板 (Project #3)](https://github.com/users/chicogong/projects/3) |
| **Pull Requests** | 代码审查、CI 门禁检验、交付成果合并 | [Pull Requests](https://github.com/chicogong/aimake-studio/pulls) |
| **Milestones** | 版本迭代追踪（`v2.0.1`、`v2.1.0`、`v2.2.0`、`v2.3.0`） | [Milestones](https://github.com/chicogong/aimake-studio/milestones) |
| **任务总看板** | 面向 Agent 的可认领任务与契约测试清单 | [`docs/BACKLOG_AND_AGENT_TASKS.md`](../BACKLOG_AND_AGENT_TASKS.md) |
| **自动化提交脚本** | 一键规范化创建与看板绑定的 Issue | `pnpm issue:create` |

---

## 2. Issue 生命周期与标准化分类

在报告缺陷或提报需求时，需采用 `.github/ISSUE_TEMPLATE/` 下的标准结构化模板：

| 类型 | 标题前缀 | 标签 (Labels) | 适用场景 |
| :--- | :--- | :--- | :--- |
| **缺陷报告** | `fix: ` | `bug` | 页面排版破损、导出崩溃、时间轴漂移、安全漏洞 |
| **功能特性** | `feat: ` | `enhancement` | 新引擎功能、新导出格式、新 CLI 命令、新 MCP 工具 |
| **模板提交** | `template: ` | `area: templates`, `community: template-submission` | 新增 3:4、16:9、4:5、9:16 参数化设计系统 |
| **重构维护** | `chore: ` | `enhancement` | 依赖升级、文档补全、CI/CD 优化、单测覆盖率增强 |

### 标签分类维度 (Taxonomy)

1. **子系统业务域 (`area: <name>`)**：
   - `area: intake`：素材摄取与爬虫（X/Twitter、微信文章、AutoClip、灵感雷达）
   - `area: distill`：知识蒸馏、Persona 克隆、Creator Wiki 生成
   - `area: create`：Calm Studio 核心画布、分镜编译器、模板渲染管线
   - `area: publish`：全渠道导出器（PNG、PPTX、PDF、HTML、公众号 CDP）
   - `area: video`：视频合成、FFmpeg 响度标准化、音画防漂移与剪映 CapCut 草稿
   - `area: templates`：36 套参数化设计系统、CSS 变量与网格系统
   - `area: mcp` / `area: acp`：Model Context Protocol 与 Agent Communication Protocol
   - `area: desktop`：macOS Swift 原生壳体包装与桌面构建
   - `area: site`：`aimake.cc` 4 语种官网与在线工坊 Web Playground
   - `area: security`：本地环回 CSRF 拦截、敏感数据审计与沙箱隔离
   - `area: ci-cd`：GitHub Actions 持续集成与发布工作流
2. **优先级 (`priority: <level>`)**：
   - `priority: p0-urgent`：致命阻塞、安全漏洞、回归故障（最优先修复）
   - `priority: p1-high`：当前里程碑关键交付
   - `priority: p2-normal`：常规优化与增强

---

## 3. GitHub Project #3 自动化看板状态机

Aimake Studio 研发看板通过 `.github/workflows/project-automation.yml` 实现全流程无感流转：

```mermaid
flowchart LR
    A["Issue 创建"] -->|自动添加| B["Todo (待办)"]
    B -->|分配认领人 / 开分支| C["In Progress (进行中)"]
    C -->|提交 PR (Closes #N)| D["In Review (审查与门禁)"]
    D -->|Squash-and-Merge 合并| E["Done (已完成)"]
```

- **Todo**：已排期或经评估进入里程碑的工作项；
- **In Progress**：已认领并建立独立分支或 Worktree 正在开发；
- **In Review**：PR 已发起，正在等待 Code Review 与 GitHub Actions CI Quality Gate 验证；
- **Done**：PR 以 Squash 方式合入 `main`，关联的 Issue 自动闭环并归档至 Done。

---

## 4. Git 规范、分支策略与 Git Worktree 隔离机制

为确保 Git 历史具备极佳的可回溯性（便于 `git bisect` 快速定位缺陷），仓库采用 **主干 Squash-and-Merge** 策略。

### Git Worktree 隔离机制（多任务 / 多 Agent 协同首选）

当多名开发者或多个并行 Agent 协作不同模块时，严禁在同一个工作区反复切分支，推荐使用 **Git Worktree** 创建独立的物理工作目录：

```bash
# 1. 获取最新主干，在独立目录检出工作树与新分支
git fetch origin main
git worktree add ../aimake-fix-branch -b fix/my-fix-topic origin/main

# 2. 进入新工作树目录安装依赖（pnpm 自动复用全局硬链接缓存，毫秒级就绪）
cd ../aimake-fix-branch
pnpm install

# 3. 编码、本地门禁验证、常规提交
pnpm typecheck
pnpm test
git commit -m "fix(subsystem): describe change affirmatively"

# 4. 推送分支并发起 Pull Request
git push -u origin fix/my-fix-topic
gh pr create --title "fix(subsystem): describe change" --body "Closes #IssueNum"

# 5. PR 合并后清理工作树
cd ../aimake
git worktree remove ../aimake-fix-branch
git branch -d fix/my-fix-topic
```

### 分支命名规范

分支统一从最新 `origin/main` 切出：

| 分支前缀 | 适用场景 | 示例 |
| :--- | :--- | :--- |
| `feat/` | 新增产品功能或系统能力 | `feat/acp-stream-protocol` |
| `fix/` | 缺陷修复与稳定性加固 | `fix/mp4-process-leak` |
| `template/` | 新增参数化设计系统 | `template/swiss-grid-magazine` |
| `refactor/` | 架构与代码重构（不改变外部行为） | `refactor/deck-ast-parser` |
| `chore/` | 构建脚本、工具链与 CI/CD 维护 | `chore/upgrade-vitest-v3` |
| `docs/` | 研发文档、设计规范与指引 | `docs/development-workflow` |

### 提交信息规范 (Conventional Commits)

格式：`<type>(<scope>): <subject>`

- **Type**：`feat`、`fix`、`docs`、`refactor`、`perf`、`test`、`chore`
- **Scope**：`(cli)`、`(studio)`、`(templates)`、`(publisher)`、`(intake)`、`(mcp)`、`(acp)`、`(desktop)`、`(site)`、`(security)`
- **范例**：`fix(security): resolve fail-open acp permission and path containment`

---

## 5. 本地质量门禁与预检流程 (Preflight Gates)

在提交 Commit 或发起 PR 前，必须在本地依次执行质量门禁命令：

```bash
# 1. 静态类型检查（0 错误）
pnpm typecheck

# 2. 单元与集成测试（100% 通过）
pnpm test

# 3. 模板与运行烟测
pnpm test:smoke

# 4. 敏感凭据与本地隐私路径扫描（必须 0 泄露）
pnpm audit:secrets

# 5. 官方网站与工坊静态编译
pnpm site:build

# 一键运行全量门禁检查
pnpm verify
```

### 本地优先与零遥测红线 (Local-First Contract)

所有提交必须遵守三项不可触碰的工程红线：
1. **零外部数据追踪**：禁止引入任何第三方埋点统计、遥测脚本或未经许可的外部通信；
2. **100% 离线可用**：核心创作、模板排版渲染及 PNG/PPTX/PDF/HTML 导出功能必须在无网环境下完全可用；
3. **本地数据主权**：所有工作区文件、幻灯片、调研素材与编译产物仅保留在用户本地目录，严禁私自外传。

---

## 6. Pull Request 提交与合并指引

```bash
# 1. 推送当前特性分支
git push -u origin fix/my-fix-topic

# 2. 通过 GitHub CLI 开启 PR（务必在正文中写明 Closes #IssueNum 关联自动关单）
gh pr create \
  --title "fix(security): resolve fail-open acp permission and path containment" \
  --body "### Summary
- Implemented Fail-Closed permission fallback on timeout
- Enforced workspace directory containment on targetDeckPath
- Added 100% regression test coverage

Closes #25"

# 3. 待 CI 绿灯与 Code Review 完成后，通过 Squash-and-Merge 合并
gh pr merge <pr-number> --squash --delete-branch
```

## macOS 桌面开发、安装与验收

### 平时打开哪一个

| 用途 | 入口 | 如何更新 |
| --- | --- | --- |
| 日常创作 | 「应用程序」里的 **Aimake**，从 [GitHub Releases](https://github.com/chicogong/aimake-studio/releases/latest) 安装 | 2.1.2 起支持在应用内检查和安装经签名验证的新发行版。更早的版本需要先用最新发行包升级一次。 |
| 日常体验主分支 | 用户应用程序目录 `~/Applications` 里的 **Aimake Dev** | 启用下方的 Dev 自动更新后，主分支的新提交会在后台构建。退出旧版后安装新版。 |
| 调试 UI 或改作品源码 | 用 `pnpm desktop:dev` 启动源码服务，再让 Aimake Dev 连接开发 URL | 保存 UI 源码后，服务重启，开发窗口自动加载新代码。若正在编辑未保存的 Markdown，窗口保留原内容并提示保存后刷新。 |

仓库里的 `dist-desktop/Aimake.app` 是打包产物，在 Spotlight 里也会显示为「Aimake」。构建和验收在临时工作树里做，日常启动用上表的入口。独立运行的 Aimake Dev 使用自己的缓存和内置程序。尚未合入的 PR 可以在专用测试目录构建和运行。

左栏切换当前工作区内的作品，顶部标签切换工作区。标签旁的「＋」打开最近工作区、选择文件夹或新建工作区。安装包文件由 Release 提供，PR 上的 CI 结果用于验收当前提交。

### 启用本机 Dev 自动更新

在具备 Node.js、pnpm、git 和 Xcode 命令行工具的开发 Mac 上执行一次：

```sh
python3 scripts/macos-dev-update.py install
```

主分支启用 GitHub 规则集。所有变更经 PR 合并，需与主分支同步，通过 GitHub Actions 的 `Typecheck, Test & Audit` 与 `macOS PR gate`，并解决开放的评审讨论。只改 `docs/` 和根目录 README 时，macOS 门禁会确认变更范围。其余改动还会触发原生 macOS 构建和自动升级回归。个人维护阶段允许作者在必需检查通过后自行合并。[主分支规则](https://github.com/chicogong/aimake-studio/rules)

登录用户的 LaunchAgent 每五分钟从官方仓库检出 `main` 的最新提交。构建在独立目录进行，用提交号识别同版本的新代码。签名验证和包内 CLI 版本检查通过后，更新器把新应用暂存在用户应用目录。正在运行的 `Aimake Dev.app` 可以继续编辑。退出后更新器原子替换应用，保留上一个版本到 `~/Applications/.aimake-dev-update/previous.app`。选择开发版菜单中的更新并重启，可回到原来的工作区、稿件或本地源码服务。

```sh
python3 scripts/macos-dev-update.py status
python3 scripts/macos-dev-update.py sync
tail -n 30 "$HOME/Library/Logs/Aimake Dev/update.log"
```

`status` 显示已安装和已暂存的提交号。构建期间断网或失败，定时任务会再次尝试。已经暂存的构建支持离线安装。运行 `python3 scripts/macos-dev-update.py uninstall` 可停用自动更新，已安装的应用和工作区继续保留。

### 两种开发入口

先在测试工作树里运行 `pnpm install --frozen-lockfile`。只改 Studio 的 TypeScript、CSS 或 HTML 时，用源码服务与测试样稿验证。界面代码变化时由 watch 重启服务，带 `dev=1` 的窗口会自动加载新代码。

```sh
test_workspace=$(mktemp -d /tmp/aimake-workspace.XXXXXX)
mkdir -p "$test_workspace/decks"
cp examples/zh-creator-flywheel.deck.md "$test_workspace/decks/trial.deck.md"
pnpm desktop:dev --workspace "$test_workspace" "$test_workspace/decks/trial.deck.md"
```

涉及 Swift、菜单栏、系统对话框等功能时，构建单独的 `Aimake Dev.app`。开发版使用 `cc.aimake.desktop.dev` 与独立的最近工作区记录，首次双击会在 `~/Library/Application Support/Aimake Dev/Workspace` 建立可编辑的样稿工作区。按需用 `--workspace` 打开指定测试目录，或用 `--url` 连接测试用的本地源码服务。

```sh
pnpm build
test_build=$(mktemp -d /tmp/aimake-dev-build.XXXXXX)
node scripts/build-macos-app.mjs --dev --out "$test_build"
open -n "$test_build/Aimake Dev.app" --args --workspace "$test_workspace"
```

需要在原生窗口里调 UI 时，先退出正在运行的开发版，再在另一个终端执行 `open "$HOME/Applications/Aimake Dev.app" --args --url "http://127.0.0.1:4319/?dev=1"`。之后持续保存代码即可直接在同一原生窗口看结果。

手工验收 PR 后用 `⌘Q` 退出临时测试实例，日常工作从 `~/Applications/Aimake Dev.app` 打开。修改 Swift 后，退出临时实例再重新构建与打开。普通的 `open` 会复用同一个运行实例。`open -n` 留给需要独立进程的测试。正式版保留 `aimake://` 的系统注册。

### 桌面交互复验

| 入口 | 本轮检查 | 后续问题 |
| --- | --- | --- |
| 设置 | 通过顶部齿轮与 macOS 设置入口打开。逐项检查外观、默认终端、视频偏好、工作区、模型和订阅。退出并重开，验证应用偏好保留。 | 单独验证不同终端和模型供应商的真实连接。 |
| 工作区标签 | 在同一个窗口往返切换两个工作区，验证作品、页码、Markdown 草稿和素材归属，检查关闭标签和键盘切换。 | 标签及未保存编辑随当前窗口会话保留。 |
| 素材 | 左栏点文件，在中间阅读 Markdown 标题、列表、表格、代码和外链；引用检查折叠在阅读页内。 | 相对图片和 Wiki 双链预览可以继续补齐。 |
| 创作与舞台 | 创作打开对话；舞台保留画布、页码与缩放。切换到创作时，关闭上一个资料或交付页面。画布快捷键不接管资料页的阅读滚动。 | 继续处理[字段级改稿 #97](https://github.com/chicogong/aimake-studio/issues/97)和[编辑确认 #41](https://github.com/chicogong/aimake-studio/issues/41)。 |
| 风格与灵感 | 风格画廊和示例按所选标签显示标题，灵感雷达无近期新闻时显示空状态，关闭后返回当前作品。 | 继续验证小窗口的导航密度，以及示例和已保存作品的区分。 |
| 交付 | 切换到「交付」或点击「导出」都显示同一主区域，关闭返回原画布。检查真实输出及预览。 | 已有[交付文件修复 PR #102](https://github.com/chicogong/aimake-studio/pull/102)与[真实导出诊断 PR #107](https://github.com/chicogong/aimake-studio/pull/107)，平台草稿按渠道验收。 |

先运行 `pnpm verify`，再用 `pnpm desktop:dmg` 生成 Preview 安装包。具备发行凭证时，正式包按[macOS 签名与公证指南](../release/macos.md)运行 `node scripts/build-macos-dmg.mjs --release`。检查 DMG 与 ZIP 的完整性、应用签名，并用隔离工作区从包内 CLI 真实导出一张 PNG。桌面包内含 Playwright 运行库，可使用本机 Chrome、Edge 或已安装的 Playwright Chromium。公开交付还需要 Developer ID 签名和公证。已打开的正式工作区和云端测试安装包分别验收。
