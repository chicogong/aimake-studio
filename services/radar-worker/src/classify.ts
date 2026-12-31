import type { RadarTagChannel, UnifiedRadarItem, VoiceRadarCategory } from './types.js';

const VOICE_AI_PATTERNS = [
  /\b(tts|asr|stt|vad|webrtc|voip|sip|livekit|pipecat|whisper|cosyvoice|kokoro|moshi|sesame|cartesia|elevenlabs|deepgram|speech-to-speech|voice agent|full-duplex|barge-in|turn-taking|realtime audio|audio llm|codec|vocoder)\b/i,
  /(实时语音|语音合成|语音识别|端到端语音|全双工|声音克隆|声码器|语音打断|语音助手)/,
];

const WORKDECK_PATTERNS = [
  /\b(claude code|codex|opencode|cursor|grok build|mcp|model context protocol|agentic|multi-agent|worktree|kanban|cli|terminal|developer workflow|coding agent|open-source|devtools|rust|golang|typescript|github actions)\b/i,
  /(开源|工作流|多智能体|编程助手|开发工具|终端|架构|命令行|工程效能)/,
];

const AIMAKE_PATTERNS = [
  /\b(ai|llm|agent|design|typography|carousel|poster|video|presentation|slides|markdown|creator|content|visual|editorial|image generation|diffusion|multimodal|ui|ux|product launch|indie hacker)\b/i,
  /(创作|排版|设计|图卡|小红书|视频|多模态|生图|独立开发|产品发布|大模型|智能体|人工智能)/,
];

export function detectLang(text: string): 'zh' | 'en' {
  const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length;
  return cjk >= 3 ? 'zh' : 'en';
}

export function classifyVoiceCategory(text: string): VoiceRadarCategory {
  const lower = text.toLowerCase();
  if (/(full-duplex|speech-to-speech|audio llm|moshi|omni|端到端|全双工)/.test(lower)) {
    return '端到端语音';
  }
  if (/(tts|text-to-speech|cosyvoice|kokoro|elevenlabs|cartesia|vocoder|语音合成|声音克隆)/.test(lower)) {
    return 'TTS';
  }
  if (/(asr|stt|whisper|deepgram|speech recognition|transcri|语音识别)/.test(lower)) {
    return 'ASR';
  }
  if (/(webrtc|rtc|vad|barge-in|turn-taking|sip|voip|打断|延迟|低时延)/.test(lower)) {
    return 'RTC 与打断';
  }
  return '开源框架';
}

export function classifyChannels(item: Pick<UnifiedRadarItem, 'title' | 'summary' | 'source' | 'category'>): {
  channels: RadarTagChannel[];
  voiceCategory?: VoiceRadarCategory;
} {
  const text = `${item.title} ${item.summary || ''} ${item.source || ''}`;
  const channels = new Set<RadarTagChannel>();
  let voiceCategory: VoiceRadarCategory | undefined;

  if (VOICE_AI_PATTERNS.some((re) => re.test(text))) {
    channels.add('voice-ai');
    voiceCategory = classifyVoiceCategory(text);
  }
  if (WORKDECK_PATTERNS.some((re) => re.test(text)) || item.category === 'dev') {
    channels.add('workdeck');
  }
  if (
    AIMAKE_PATTERNS.some((re) => re.test(text)) ||
    item.category === 'ai-tech' ||
    item.category === 'creative' ||
    item.category === 'social'
  ) {
    channels.add('aimake');
  }
  if (channels.size === 0) {
    channels.add('aimake');
  }
  return { channels: [...channels], voiceCategory };
}

export function inferSuggestedTemplate(
  title: string,
  summary = ''
): { template: string; aspectRatio: '3:4' | '16:9' | '4:5' | '9:16' } {
  const text = `${title} ${summary}`.toLowerCase();
  if (/(benchmark|跑分|发布|launch|metric|vs|芯片|架构|deepseek)/.test(text)) {
    return { template: 'apple-bento-launch', aspectRatio: '3:4' };
  }
  if (/(paper|论文|research|arxiv|algorithm|proof|architecture)/.test(text)) {
    return { template: 'ppt-tech-architecture', aspectRatio: '16:9' };
  }
  if (/(深度|复盘|思考|观点|商业|essay|guide|analysis)/.test(text)) {
    return { template: 'xhs-paper-editorial', aspectRatio: '3:4' };
  }
  if (/(cli|terminal|rust|git|kernel|open-source|开源)/.test(text)) {
    return { template: 'ppt-linear-dark', aspectRatio: '16:9' };
  }
  return { template: 'xhs-swiss-grid', aspectRatio: '3:4' };
}
