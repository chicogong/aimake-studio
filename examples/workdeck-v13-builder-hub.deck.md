---
title: 一个人管 6 个 AI 员工：WorkDeck v1.3 + Aimake Studio 双引擎实战
template: xhs-warm-magazine
aspect: 3:4
locale: zh-CN
author: Chico Gong · Aimake Studio
date: 2026-12-18
---

<!-- scene: s1 | layout: hero | eyebrow: BUILDER ⇄ SELLER · DEC 2026 -->
<!-- director: focus=[0.50,0.45] zoom=1.35 -->
# 一个人管 6 个 AI 员工，为什么反而更清静？
## 当想法、派工、验收和内容分发全部文件化，AI 才真正变成团队

- **Builder Hub（WorkDeck v1.3）**：把灵感、待办、周期巡检与多 Agent 交付关进同一套本地 Markdown 协议
- **Seller Engine（Aimake Studio）**：一份 `.deck.md` 原稿，一键编译小红书套图、公众号、PPTX 与短视频

---

<!-- scene: s2 | layout: split | eyebrow: 01 · ZERO-COLLISION AGENT HUB -->
<!-- director: focus=[0.52,0.44] zoom=1.38 -->
# 6 个 Agent 同仓并行，怎么做到不撞车？
## 原子领取 + 名册分工 + 5 小时额度冷却，全是纯本地协议

- **原子防撞**：`poll` / `todo claim` 同一把文件锁登记归属，谁先领谁干，绝不重复造轮子
- **能力分层**：写代码走交互式 `codex` / `claude` / `gemini`，巡检走只读低成本 `agy` / `opencode`
- **额度保护**：支持 `--after 5h` 延迟启动与 `--for 5h` 窗口冷却，到期自动恢复、空闲 0 Token

---

<!-- scene: s3 | layout: metrics | eyebrow: 02 · EVIDENCE-FIRST DELIVERY -->
<!-- director: focus=[0.50,0.50] zoom=1.35 -->
# 告别「我改好了」，用证据和心跳替代盯盘
## WorkDeck v1.3 补齐最后三块自动化拼图

- **周期任务 `SCHED-*`**：支持固定 Cron、完成后顺延与弹性窗口，单心跳后台自动触发 `sync auto`
- **异常信号 `NOTICE-*`**：正常巡检零 Git 噪音，连续失败防抖后推送 Bark / macOS 原生通知
- **指针记忆 `memory`**：按 `global` / `open-source` / `personal` 域隔离，踩坑只进 `_inbox.md` 待审池

---

<!-- scene: s4 | layout: split | eyebrow: 03 · ONE SOURCE, FIVE DELIVERABLES -->
<!-- director: focus=[0.50,0.48] zoom=1.38 -->
# 做完产品怎么发声？直接喂给 Aimake Studio
## 把更新日志与真实截图编译成全平台内容包

- **3x Retina 套图**：36 套出版级设计基因，告别千篇一律的 AI 塑料风排版
- **公众号 & 可编辑 PPTX**：内联 HTML 一键粘贴不跑版，原生矢量 PPT 随时微调
- **短视频与剪映草稿**：搭配 `promo-studio` 导演引擎，自动生成运镜、光标点击与微音效

---

<!-- scene: s5 | layout: checklist | eyebrow: 04 · START IN 60 SECONDS -->
<!-- director: focus=[0.48,0.56] zoom=1.35 -->
# 60 秒跑通你的一人 AI 产线
## 数据留在你硬盘，模型随你随时换

1. 用 `workdeck init` 建立本地 `.workdeck` 工作区，或让 AI 照着 `INSTALL_BY_AI.md` 自动装好
2. 用 `workdeck status --format md` 三秒掌握全局大盘、高优未认领与待验收队列
3. 交付完成后，把核心进展写成 `.deck.md`，运行 `aimake render` 直出全平台作品
4. 两套工具全部 **MIT 开源**，零云端锁定：`github.com/chicogong/workdeck` · `aimake.cc`
