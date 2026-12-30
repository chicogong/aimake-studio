# 在 AI 工具里使用 Aimake Studio

从 [GitHub Releases](https://github.com/chicogong/aimake-studio/releases/latest) 下载 `aimake-local-marketplace-<版本>.zip`（或按文末[从源码构建](#从源码构建)生成）并解压，得到 `aimake-local/`。本机需要 Node.js 22 或更新版本。这个目录包含插件市场、MCP 服务、创作技能、模板和示例作品。将目录保存在固定位置，供宿主安装和更新。

## Codex

在解压位置执行以下命令。安装后在选定的创作工作区开启新会话，启用 Aimake Studio 插件。

```sh
codex plugin marketplace add ./aimake-local
codex plugin add aimake@aimake-local
codex plugin list --marketplace aimake-local
```

可以给 AI 一条具体的任务。

> 找一条近 30 天的科技新闻，核对发布原文和社区讨论，先把选题和出处给我。沿用上期作品的版式做四张卡片，保存可编辑原稿、离线 HTML 和平台发布包。把已确认的风格与下期要回答的问题记回这个工作区。

插件通过 stdio 在本机启动包内的 Aimake MCP 服务。让宿主使用当前工作区的绝对路径读写作品，再按需要调用 Wiki、排版和交付工具。联网搜集热点需要网络，HTML 阅读和本地编译可离线进行。图片与 PDF 导出还需要本机 Chrome、Edge 或兼容的 Playwright Chromium。MP4 导出还需要 FFmpeg。平台文件在本地生成，最终发布在平台编辑器完成。

## Claude Code 和其他 MCP 客户端

Claude Code 可通过 `/plugin marketplace add ./aimake-local` 与 `/plugin install aimake@aimake-local` 载入同一目录。支持 stdio 的其他客户端可添加名为 `aimake` 的服务，命令填 `node`，两个参数依次填解压目录中 `plugins/aimake/dist/cli.js` 的绝对路径和 `mcp`。WorkBuddy 配置示例在 `plugins/aimake/integrations/workbuddy/mcp.json`，导入前将 `${PLUGIN_ROOT}` 替换为实际插件目录。

## 从源码构建

在仓库根目录运行 `pnpm install --frozen-lockfile` 和 `pnpm plugin:pack`。ZIP 文件位于 `dist-exports/plugin/`。开发机可以运行 `pnpm plugin:verify`，从新建的临时 Codex 配置安装插件，验证工具与渲染，然后清理临时文件。

[OpenAI 插件打包规范](https://developers.openai.com/plugins/build/plugins/) · [本地 MCP 服务器配置](https://developers.openai.com/plugins/deploy/desktop-only/)
