---
title: aidone.cc V3 · 零上传本地隐私工具箱与 20 套 Agent Skill
template: xhs-pastel-carousel
locale: zh-CN
aspect: 3:4
author: Chico Gong · aidone.cc
handle: "@chicogong"
theme: light
watermark: true
---

<!-- scene: cover | layout: cover | eyebrow: 隐私自查 · 01 | cite: aidone.cc V3 · 零上传本地工具箱 -->

# 敏感图片传陌生网站，你真的放心吗？

## 微信原图自带家庭 GPS、身份证发中介怕留底、证件照排版动辄 30 块

- **原图裸奔风险**：手机拍的 JPG 往往内嵌拍摄机型、时间与精确经纬度
- **证件留底隐患**：给身份证加水印或拼 A4，上传陌生服务器极易二次泄露
- **重复收费割韭菜**：换底色、拼 6 寸冲印版、压图到 100KB 动辄弹登录收费

::: speech
高频敏感小事不该交给云端黑盒——我把 6 套常用工具全部搬进了浏览器本地。
:::

> “数据从不离开你的设备，才是最彻底的隐私保护。” — aidone.cc

---

<!-- scene: architecture | layout: metrics | eyebrow: 零上传架构 · 02 | cite: HTML5 Canvas + AES-256-GCM -->

# 01 · 6 套本地隐私工具，0 KB 云端上传

## 全部图像处理在浏览器 Canvas 算完，断网、飞行模式照常秒开

```metric
- 云端文件上传: 0 KB (纯浏览器本地计算)
- 高频隐私工具: 6 套 (打码/水印/复印件/证件照/EXIF/压缩)
- 静态预渲染页: 88 页 (PWA v7 离线可用)
```

- **打码与防盗水印**：支持 `Cmd+V` 粘贴截图、马赛克/高斯模糊与自动今日日期水印
- **1:1 身份证复印件**：按 `85.6×54mm` 300 DPI 自动拼 A4，带黑白复印滤镜
- **EXIF 清理与压图**：解析二进制 GPS 经纬度一键抹除，精准压至目标 KB

::: speech
打开 F12 看 Network 面板：拖入任何敏感证件图，图像处理与导出过程 0 字节上传。
:::

> “不收钱、不登录、不上传，3 分钟解决日常最烦人的隐私杂活。” — Chico Gong

---

<!-- scene: exif_compress | layout: comparison | eyebrow: 发图防泄密 · 03 | cite: /tools/exif · /tools/compress -->

# 02 · 发原图先抹 GPS，传表单精准压 KB

## 手机照片二进制解析即刻见真章，顺手压到 50KB/100KB 不糊图

```compare
直接发手机原图 :: 内嵌精确经纬度（如 39.9211, 116.4439） | 暴露拍摄机型、镜头参数与时间戳 | 4MB 原图传政务/求职表单直接报错
aidone 本地处理 :: 二进制扫描 EXIF 与 GPS，一键彻底剥离 | 二分法精准压至 ≤50/100/200/500KB | JPG/WebP/PNG 批量转换，画质零明显折损
```

- **真实二进制扫描**：非表面伪装，直接读取 JPEG APP1 段定位经纬度与设备信息
- **一键干净导出**：勾选重绘剥离元数据，导出全新无痕图片，发群聊发二手平台更安心
- **表单救星预设**：内置求职、报名、政务系统最常见的 50KB–1MB 五档精准体积上限

::: speech
给陌生人发原图或挂闲鱼前，顺手拖进 /tools/exif 过一遍，2 秒消除定位风险。
:::

> “隐私泄露往往不在大漏洞，而在随手发出的一张原图。” — aidone.cc

---

<!-- scene: id_suite | layout: metrics | eyebrow: 证件全家桶 · 04 | cite: /tools/id-copy · /tools/id-photo -->

# 03 · 身份证 1:1 拼 A4 & 八国领馆证件照

## 告别打印店高价排版与模糊拉伸，手机电脑都能直接出冲印级成品

```metric
- 身份证物理比例: 85.6×54mm (300 DPI 精准 1:1)
- 内置证件照规格: 8 大标准 (申根/美签/日签/英签/护照/雅思/1寸/2寸)
- 手机端导出方式: 1 键直存 (Web Share 原生存相册)
```

- **身份证复印件台**：正反面自动对齐居中、一键黑白复印件质感，叠加「仅限XX使用」斜向防盗水印
- **八国领馆标准照**：直达 `/tools/id-photo/schengen` 等专属规格页，自动裁切换底色并拼成 6 寸冲印图
- **移动端丝滑体验**：底部 5 键导航栏 + 原生分享面板，手机做完直接存进系统相册或发微信打印

::: speech
去冲印店花 30 块排的 6 寸版，自己 30 秒生成高清图拿去洗只要几毛钱。
:::

> “把复杂尺寸标准写进代码，把省下的钱和时间留给用户。” — aidone.cc

---

<!-- scene: agent_skills | layout: code | eyebrow: Agent 生态 · 05 | cite: /skills/index.json · 20 套 SKILL.md -->

# 04 · 20 套可安装 AI Skill，让助手先脱敏

## 不仅给人用，还通过标准 SKILL.md 与 llms-full.txt 接入主流 AI 助手

```bash
# Claude Code (~/.claude/skills)
curl -fsSL --create-dirs https://aidone.cc/skills/aidone-privacy-toolbox/SKILL.md \
  -o ~/.claude/skills/aidone-privacy-toolbox/SKILL.md

# Gemini CLI & Codex (~/.agents/skills)
curl -fsSL --create-dirs https://aidone.cc/skills/aidone-privacy-toolbox/SKILL.md \
  -o ~/.agents/skills/aidone-privacy-toolbox/SKILL.md
```

- **4 套旗舰隐私技能**：`aidone-privacy-toolbox`、证件照合规核查、文档脱敏预检、EXIF 图片卫生
- **16 套高频生活技能**：覆盖签证材料核对、求职简历脱敏、文件整理，亦支持 Cursor Rules (`.mdc`)
- **全站 GEO/SEO 友好**：提供 `llms-full.txt` 与 `/skills/index.json`，问 AI 怎么给证件打码也能直接调起

::: speech
以前是人找工具；装上 SKILL.md 后，你的 AI 助手干活前就会主动帮你做隐私预检。
:::

> “好的工具站不仅服务人类浏览，也该对 AI Agent 开箱即用。” — @chicogong

---

<!-- scene: cta | layout: bullets | eyebrow: 立即体验 · 06 | cite: aidone.cc -->

# 05 · 零注册、可离线、开源可自托管

## 收藏这一个书签，覆盖日常 90% 的隐私图片与证件处理需求

- **桌面端极速切换**：全站支持 `⌘K` 全局命令面板，1 秒直达任意工具或 20 套 Skill
- **移动端原生手感**：安全区底部导航栏 + 深浅色模式自适应，随时掏出手机应急处理
- **免费开源可自建**：零弹窗广告、零账号绑定，开发者也可按需自托管到个人域名
- **立即访问体验**：浏览器打开 `aidone.cc`，试试用内置示例图体验 EXIF 经纬度检测

::: speech
先收藏再试试：下次要发身份证、改证件照或清原图定位，直接打开 aidone.cc。
:::

> “把高频小工具做成零上传的公共基础设施。” — Chico Gong · aidone.cc
