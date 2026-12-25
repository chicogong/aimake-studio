---
title: 2026 实时语音 AI 选型全景卡 · Voice AI Radar
template: xhs-pastel-carousel
locale: zh-CN
aspect: 3:4
author: Chico Gong · realtime-ai.chat
handle: "@chicogong"
theme: light
watermark: true
---

<!-- scene: cover | layout: cover | eyebrow: 全景雷达 · 01 | cite: realtime-ai.chat · Voice AI Radar -->

# 2026 实时语音 AI，怎么选不踩坑？

## 端到端语音、超低延迟 TTS、实时 ASR 与开源运行时全景速览

- **两条路线并行**：闭源端到端 API 主打情绪拟人，开源级联管线主打可控与低成本
- **延迟进入百毫秒**：主流流式 TTS 首包已压到 **97ms–200ms** 区间
- **运行时决定体验**：打断恢复、VAD 与 Playout Truth 才是真实对话分水岭

::: speech
先定业务场景（多模态同传 / 电话外呼 / 中文自托管），再反推技术栈。
:::

> “模型决定上限，语音管线与打断工程决定用户愿不愿意聊满 3 分钟。” — realtime-ai.chat

---

<!-- scene: e2e | layout: comparison | eyebrow: 端到端模型 · 02 | cite: realtime-ai.chat/radar/ -->

# 端到端语音双雄：Gemini Live vs OpenAI

## 多模态同传看 Gemini，电话外呼与强情绪拟人看 OpenAI

```compare
Gemini 4 Live / 2.5 Flash :: 首包延迟约 390ms | 原生多模态实时对话与多语种同传 | 函数调用链路成熟，适合视觉+语音并发
OpenAI gpt-realtime-2.1 :: P95 延迟较前代降低 25% | 强情绪拟人表现与原生 SIP 电话接入 | 支持 Remote MCP 工具调用扩展
```

- **上手速度最快**：一条 WebSocket / WebRTC 连接省去 ASR+LLM+TTS 级联编排
- **成本与可控边界**：高并发小时计费与专属品牌音色定制，仍需结合业务规模核算

::: speech
需要看屏幕/看摄像头边看边聊选 Gemini；主打外呼客服和强情绪拟人选 OpenAI。
:::

> “端到端 API 把延迟和情绪体验拉高了，但可控性依然是级联架构的主场。” — Voice AI Radar

---

<!-- scene: tts | layout: metrics | eyebrow: 流式 TTS · 03 | cite: realtime-ai.chat/radar/ -->

# 开源 TTS 三强：从 97ms 到纯 CPU 边缘部署

## 百毫秒级开源流式合成已成熟，普通播报不再需要高价闭源

```metric
- Qwen3-TTS 首包: 97ms (Apache 2.0 · 3秒零样本克隆)
- CosyVoice 3 首包: 150ms (中文自然度强 · 18+方言)
- Pocket TTS 延迟: 200ms (100M 参数 · 纯 CPU 可跑)
```

- **Qwen3-TTS (0.6B / 1.7B)**：自托管低延迟与 3 秒音色克隆综合首选
- **CosyVoice 3 (0.5B)**：中文高自然度与跨语种双向流式克隆表现突出
- **Pocket TTS (100M)**：MIT / CC BY 4.0，无 GPU 边缘节点也能跑出实时语音

::: speech
有 GPU 优先 Qwen3-TTS / CosyVoice 3；纯 CPU 端侧或边缘节点直接上 Pocket TTS。
:::

> “百毫秒级开源 TTS 已经成熟，团队可以把预算留给核心业务逻辑。” — @chicogong

---

<!-- scene: asr | layout: bullets | eyebrow: 实时 ASR · 04 | cite: realtime-ai.chat/radar/ -->

# 实时 ASR 与对话级轮次检测

## 语音助手显得“迟钝”或“乱抢话”，一半锅在识别与端点判定

- **Deepgram Flux v1.5 / Nova-3**：面向 Voice Agent 打造的对话级低延迟流式识别
- **双轨轮次判定**：静音端点（VAD）负责毫秒级切分，语义检测避免用户停顿思考时误抢话
- **降噪与回声消除**：WebRTC AEC 是外放场景下支持随时打断（Barge-in）的基础设施

::: speech
上线前务必在真实外放环境压测打断延迟，别只看实验室静音音频 WER。
:::

> “能听清只是及格线，知道用户什么时候真正说完，才像真人对话。” — Voice AI Radar

---

<!-- scene: runtime | layout: comparison | eyebrow: 开源框架 · 05 | cite: realtime-ai.chat/radar/ -->

# 开源编排框架：LiveKit、Pipecat 与 TurnPilot

## 多人房间选 LiveKit，灵活实验选 Pipecat，本地极简选 Open Voice Agent

```compare
LiveKit 1.9 / Pipecat 1.18 :: LiveKit (Apache 2.0) 房间与 SIP 最稳 | Pipecat (BSD-2) Python 管线插件丰富 | 适合云端大规模生产部署
Open Voice Agent + TurnPilot :: 692ms 端到端首帧实测 | MIT 协议、零核心重依赖、本地优先 | 内置 Playout Truth 与可打断实验
```

- **减少重复造轮子**：音频帧缓冲、静音丢包补偿、Barge-in 状态机都应交给成熟运行时
- **Playout Truth 关键性**：只有精准知道“哪一帧已经播到耳朵里”，打断后的上下文才不乱

::: speech
团队上线音视频房选 LiveKit，个人/小团队做本地极简可控实验选 Open Voice Agent。
:::

> “真正拉开 Voice Agent 差距的，是打断那一刻的音频状态是否干净。” — @chicogong

---

<!-- scene: recipe | layout: code | eyebrow: 选型决策 · 06 | cite: realtime-ai.chat -->

# 10 秒落地方案速查表

## 按业务场景直接套用经过实测的 2026 实时语音技术栈

```text
1. 多模态助手 / 同传  -> Gemini Live + WebRTC
2. 拟人客服 / SIP外呼 -> OpenAI gpt-realtime-2.1 + LiveKit
3. 中文高性价比自托管 -> Deepgram Flux + LLM + Qwen3-TTS / CosyVoice 3
4. 无 GPU 端侧轻量版  -> Pocket TTS (100M) + Open Voice Agent
```

- **持续追踪**：完整每周更新榜单与实测文章，持续收录于 **realtime-ai.chat/radar/**
- **即用对照**：先按场景选一套跑通最小闭环，再按 P95 延迟逐段替换瓶颈模块

::: speech
收藏本组卡片，下次搭 Voice Agent 直接按 4 条路线对照落地。
:::

> “每周三定时巡检更新，只记经得起真实延迟测试的语音工具。” — realtime-ai.chat
