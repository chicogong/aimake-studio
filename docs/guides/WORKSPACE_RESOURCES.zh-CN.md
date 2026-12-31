# 在作品中使用科技素材与版式组件

打开本地 Studio，选中作品中要接续的那一页，进入左侧「风格与同款」里的「素材与组件」。可以按名称、作者或许可搜索。点击「来源与许可」可阅读使用条件，并前往原始出处。

| 资源 | 实际插入的内容 | 来源和使用条件 |
| --- | --- | --- |
| 太空菜园的实验舱 | 一页 NASA Ohalo III 实验装置的真实照片，含 NASA 署名、图号 JSC2026E415098 和出处。 | 2026 年 11 月 27 日的 [NASA 实验介绍](https://science.nasa.gov/science-research/biological-physical-sciences/nasas-ng-25-mission-to-launch-pioneering-space-crops-research/)及 [NASA 媒体使用指南](https://www.nasa.gov/nasa-brand-center/images-and-media/)。 |
| 请求分流图 | 一页带五个节点的 Mermaid 流程图，保留浏览器、缓存、网关及两种服务的连接关系。可编辑节点、增删分支。 | 示例取自 Mermaid 的客户端和服务示意图，Aimake 提供中文适配。[原始示例](https://mermaid.js.org/syntax/flowchart.html) · [MIT 许可](https://github.com/mermaid-js/mermaid/blob/develop/LICENSE) |

1. 选择「安装到工作区」。当前精选资源随 Aimake 提供，预览、安装、插入及卸载都可离线完成。来源和许可链接在浏览器中打开。
2. 选择「插入摄影页」或「插入流程图」。新页紧接当前页，并沿用作品模板。原稿已有未保存内容时，会转到源码编辑器，可核对后点「保存源码」。
3. 要调整流程图，打开「编辑」中的源码，把 Mermaid 代码里的 `Cache[本地缓存]` 改成 `Cache[离线缓存]` 并保存。也可以让已经接入工作区的 AI 工具只改这个节点。图形会随 Markdown 重新生成，导出的独立 HTML 可离线阅读。
4. 回到同一资源条目点「卸载」。安装文件位于工作区的 `.aimake/installed-resources/`。作品使用的照片已复制到该稿件旁的 `assets/`，流程图和许可声明已写入原稿。要搬走作品，请连同照片目录一起复制，或者导出内嵌图像的 HTML。

## 从外部 AI 工具使用

接入 Aimake MCP 的宿主可用 `aimake_market_search` 按 `q: "NASA"` 或 `q: "Mermaid"` 发现资源，用 `aimake_market_install` 传入 `itemSpec` 与 `workspaceDir` 安装。回执中的 `relativePath` 相对于目标工作区，另外包含来源、许可和 SHA-256。让 AI 把组件内容复制到当前稿，或把照片复制到原稿旁的 `assets/`，保留署名，再用 `aimake_render_deck` 预览或导出。已通过实际 stdio 会话验证搜索、安装、改写节点后离线渲染 HTML。

在工作区的终端也可以完成同一套操作。

```sh
aimake market search Mermaid
aimake market install mermaid-request-flow@1.0.0
aimake market installed
aimake market remove mermaid-request-flow
```

本地浏览器和桌面工作台共用工作区安装状态。公开 Playground 的静态体验使用自带样稿。当前目录由项目精选和验证；新增条目通过仓库维护，尚无第三方自助投稿入口。

[实际浏览器验收流程](../../tests/e2e/desktop-and-marketplace.spec.ts) · [原稿保留、文件完整性和卸载回归](../../tests/market-resources.test.ts)
