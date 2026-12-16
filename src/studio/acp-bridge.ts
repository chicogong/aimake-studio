import { spawn, type ChildProcess } from 'node:child_process';
import fsSync from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { resolveExecutable } from './terminal-bridge.js';

export const ACP_PROVIDER_IDS = [
  'aimake',
  'opencode',
  'agy',
  'codebuddy',
  'codex',
  'claude',
  'gemini',
] as const;

export type AcpProviderId = (typeof ACP_PROVIDER_IDS)[number];

export function isAcpProviderId(value: unknown): value is AcpProviderId {
  return typeof value === 'string' && (ACP_PROVIDER_IDS as readonly string[]).includes(value);
}

interface ExternalProviderSpec {
  id: Exclude<AcpProviderId, 'aimake'>;
  label: string;
  description: string;
  binary: string;
  args: string[];
  displayCommand: string;
  installHint: string;
}

const EXTERNAL_PROVIDERS: readonly ExternalProviderSpec[] = [
  {
    id: 'opencode',
    label: 'OpenCode ACP',
    description: '推荐默认联调 · 通过 opencode acp 直连本机 OpenCode Agent 读写工作区',
    binary: 'opencode',
    args: ['acp'],
    displayCommand: 'opencode acp',
    installHint: 'brew install opencode',
  },
  {
    id: 'agy',
    label: 'Antigravity (agy)',
    description: '通过官方 agy acp 沙箱模式接入 Google Antigravity（不读取 OAuth 凭据）',
    binary: 'agy',
    args: ['acp', '--sandbox', '--include-default-customizations=false'],
    displayCommand: 'agy acp --sandbox --include-default-customizations=false',
    installHint: '安装 Google Antigravity CLI 并执行 agy login',
  },
  {
    id: 'codebuddy',
    label: 'CodeBuddy Code',
    description: '通过 codebuddy --acp 接入腾讯 CodeBuddy Code Agent',
    binary: 'codebuddy',
    args: ['--acp'],
    displayCommand: 'codebuddy --acp',
    installHint: 'npm i -g @tencent-ai/codebuddy-code',
  },
  {
    id: 'codex',
    label: 'Codex ACP',
    description: '通过 codex-acp 接入 OpenAI Codex 官方 ACP 适配器',
    binary: 'codex-acp',
    args: [],
    displayCommand: 'codex-acp',
    installHint: 'npm i -g @agentclientprotocol/codex-acp',
  },
  {
    id: 'claude',
    label: 'Claude Code ACP',
    description: '通过 claude-agent-acp 接入 Claude Code 官方 ACP 适配器',
    binary: 'claude-agent-acp',
    args: [],
    displayCommand: 'claude-agent-acp',
    installHint: 'npm i -g @agentclientprotocol/claude-agent-acp',
  },
  {
    id: 'gemini',
    label: 'Gemini CLI ACP',
    description: '通过 gemini --acp 接入 Google Gemini CLI Agent',
    binary: 'gemini',
    args: ['--acp'],
    displayCommand: 'gemini --acp',
    installHint: 'npm i -g @google/gemini-cli',
  },
];

export interface AcpProviderInfo {
  id: AcpProviderId;
  label: string;
  description: string;
  available: boolean;
  command: string;
}

export interface AcpBridgeEvent {
  seq: number;
  ts: number;
  type:
    | 'connected'
    | 'status'
    | 'reasoning'
    | 'chunk'
    | 'tool'
    | 'approval'
    | 'deck'
    | 'complete'
    | 'error'
    | 'stderr'
    | 'stopped';
  provider: AcpProviderId | null;
  sessionId?: string;
  status?: string;
  progress?: number;
  text?: string;
  deckMarkdown?: string;
  toolCallId?: string;
  toolName?: string;
  toolInput?: unknown;
  toolOutput?: unknown;
  durationMs?: number;
}

export interface AcpBridgeStatus {
  connected: boolean;
  busy: boolean;
  provider: AcpProviderId | null;
  sessionId: string | null;
  workspaceDir: string | null;
  protocolVersion: string | null;
  agentName: string | null;
  agentVersion: string | null;
  providers: AcpProviderInfo[];
}

interface PendingRpc {
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

const MAX_EVENT_HISTORY = 160;

export class StudioAcpBridge {
  private proc: ChildProcess | null = null;
  private rl: readline.Interface | null = null;
  private nextRpcId = 1;
  private pending = new Map<number, PendingRpc>();
  private listeners = new Set<(ev: AcpBridgeEvent) => void>();
  private eventSeq = 0;
  private history: AcpBridgeEvent[] = [];
  private toolStartTimes = new Map<string, number>();
  private toolNames = new Map<string, string>();

  private provider: AcpProviderId | null = null;
  private sessionId: string | null = null;
  private workspaceDir: string | null = null;
  private protocolVersion: string | null = null;
  private agentName: string | null = null;
  private agentVersion: string | null = null;
  private busy = false;

  private readonly autoApprovePermissions: boolean;

  constructor(
    private readonly resolveCliPath: () => string,
    options: { autoApprovePermissions?: boolean } = {}
  ) {
    this.autoApprovePermissions = Boolean(options.autoApprovePermissions);
  }

  getProviders(): AcpProviderInfo[] {
    const cliPath = this.resolveCliPath();
    const builtin: AcpProviderInfo = {
      id: 'aimake',
      label: 'Aimake 内置 ACP',
      description: '零外部依赖，直接通过标准 ACP JSON-RPC 2.0 协议生成与更新分镜作品',
      available: fsSync.existsSync(cliPath),
      command: `node ${path.basename(cliPath)} acp`,
    };
    const externals: AcpProviderInfo[] = EXTERNAL_PROVIDERS.map((spec) => ({
      id: spec.id,
      label: spec.label,
      description: spec.description,
      available: Boolean(resolveExecutable(spec.binary)),
      command: spec.displayCommand,
    }));
    return [builtin, ...externals];
  }

  getStatus(): AcpBridgeStatus {
    const connected = Boolean(
      this.proc && !this.proc.killed && this.proc.exitCode === null && this.sessionId
    );
    return {
      connected,
      busy: connected && this.busy,
      provider: connected ? this.provider : null,
      sessionId: connected ? this.sessionId : null,
      workspaceDir: connected ? this.workspaceDir : null,
      protocolVersion: connected ? this.protocolVersion : null,
      agentName: connected ? this.agentName : null,
      agentVersion: connected ? this.agentVersion : null,
      providers: this.getProviders(),
    };
  }

  getHistory(): AcpBridgeEvent[] {
    return [...this.history];
  }

  subscribe(listener: (ev: AcpBridgeEvent) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(partial: Omit<AcpBridgeEvent, 'seq' | 'ts' | 'provider'>): void {
    const ev: AcpBridgeEvent = {
      seq: ++this.eventSeq,
      ts: Date.now(),
      provider: this.provider,
      ...partial,
    };
    this.history.push(ev);
    if (this.history.length > MAX_EVENT_HISTORY) {
      this.history.shift();
    }
    for (const listener of this.listeners) {
      try {
        listener(ev);
      } catch {
        // ignore listener failure
      }
    }
  }

  async connect(
    workspaceDir: string,
    provider: AcpProviderId = 'aimake'
  ): Promise<AcpBridgeStatus> {
    const resolvedWs = path.resolve(workspaceDir);

    if (
      this.proc &&
      !this.proc.killed &&
      this.proc.exitCode === null &&
      this.provider === provider &&
      this.workspaceDir === resolvedWs &&
      this.sessionId
    ) {
      return this.getStatus();
    }

    await this.stop();

    let bin: string;
    let args: string[];
    let fallbackAgentName = 'Aimake ACP';

    if (provider === 'aimake') {
      const cliPath = this.resolveCliPath();
      if (!fsSync.existsSync(cliPath)) {
        throw new Error(`未找到 Aimake CLI 构建产物：${cliPath}`);
      }
      bin = process.execPath;
      args = [cliPath, 'acp', '--workspace', resolvedWs];
    } else {
      const spec = EXTERNAL_PROVIDERS.find((p) => p.id === provider);
      if (!spec) {
        throw new Error(`未知的 ACP 代理：${provider}`);
      }
      const resolvedBin = resolveExecutable(spec.binary);
      if (!resolvedBin) {
        throw new Error(
          `本机未检测到 ${spec.label}（${spec.binary}），安装提示：${spec.installHint}；或切换为 Aimake 内置 ACP`
        );
      }
      bin = resolvedBin;
      args = [...spec.args];
      fallbackAgentName = spec.label;
    }

    const child = spawn(bin, args, {
      cwd: resolvedWs,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: {
        ...process.env,
        AIMAKE_WORKSPACE_DIR: resolvedWs,
        AIMAKE_CLI_DIRECT_RUN: '1',
      },
    });

    this.proc = child;
    this.provider = provider;
    this.workspaceDir = resolvedWs;
    this.history = [];
    this.toolStartTimes.clear();
    this.toolNames.clear();

    const rl = readline.createInterface({ input: child.stdout! });
    this.rl = rl;

    rl.on('line', (line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      this.handleStdoutLine(trimmed);
    });

    child.stderr?.on('data', (chunk: Buffer) => {
      const text = chunk.toString('utf8').trim();
      if (!text) return;
      this.emit({
        type: 'stderr',
        sessionId: this.sessionId || undefined,
        text: text.slice(0, 600),
      });
    });

    child.once('error', (err) => {
      if (this.proc === child) {
        this.rejectAllPending(new Error(`ACP 进程启动失败: ${err.message}`));
        this.proc = null;
        this.rl = null;
        this.busy = false;
        this.sessionId = null;
        this.emit({
          type: 'error',
          text: `ACP 进程启动失败: ${err.message}`,
        });
      }
    });

    child.once('exit', (code, signal) => {
      if (this.proc === child) {
        this.rejectAllPending(new Error(`ACP 进程已退出 (code=${code}, signal=${signal})`));
        this.proc = null;
        this.rl = null;
        this.busy = false;
        this.sessionId = null;
        this.emit({
          type: 'stopped',
          text: `ACP 会话已断开${code !== null ? ` (exit ${code})` : ''}`,
        });
      }
    });

    try {
      const initResult = (await this.sendRpc(
        'initialize',
        {
          protocolVersion: provider === 'aimake' ? '2024-11-05' : 1,
          clientInfo: { name: 'aimake-studio-workbench', version: '2.1.2' },
          clientCapabilities: {},
        },
        15_000
      )) as Record<string, unknown>;

      this.protocolVersion = String(initResult?.protocolVersion ?? (provider === 'aimake' ? '2024-11-05' : '1'));
      const agentInfo = (initResult?.agentInfo ?? {}) as Record<string, unknown>;
      this.agentName = String(agentInfo.name ?? fallbackAgentName);
      this.agentVersion = String(agentInfo.version ?? '');

      const sessionResult = (await this.sendRpc(
        'session/new',
        {
          cwd: resolvedWs,
          mcpServers: [],
        },
        15_000
      )) as Record<string, unknown>;

      this.sessionId = String(sessionResult?.sessionId ?? '');
      if (!this.sessionId) {
        throw new Error('ACP session/new 未返回 sessionId');
      }

      this.emit({
        type: 'connected',
        sessionId: this.sessionId,
        text: `已连接 ${this.agentName}${this.agentVersion ? ` v${this.agentVersion}` : ''}（会话 ${this.sessionId.slice(0, 12)}）`,
      });

      return this.getStatus();
    } catch (err) {
      await this.stop();
      throw err;
    }
  }

  async prompt(
    text: string,
    options: {
      template?: string;
      locale?: string;
      activeDeckRel?: string;
      activeSlideIndex?: number;
    } = {}
  ): Promise<{
    ok: boolean;
    sessionId: string;
    status: string;
    responseText: string;
    deckMarkdown?: string;
    rawResult: unknown;
  }> {
    const trimmed = text.trim();
    if (!trimmed) throw new Error('prompt 不能为空');
    if (!this.proc || !this.sessionId) {
      throw new Error('ACP 尚未连接，请先启动会话');
    }
    if (this.busy) {
      throw new Error('当前 ACP 正在执行上一个任务，请等待完成或点击取消');
    }

    const activeSessionId = this.sessionId;
    this.busy = true;
    this.toolStartTimes.clear();
    this.toolNames.clear();
    this.emit({
      type: 'status',
      sessionId: activeSessionId,
      status: 'running',
      text: '已发送 ACP session/prompt，等待流式响应…',
    });

    try {
      const targetDeckPath =
        options.activeDeckRel && this.workspaceDir
          ? path.resolve(this.workspaceDir, options.activeDeckRel)
          : options.activeDeckRel || undefined;

      const rpcParams: Record<string, unknown> =
        this.provider === 'aimake'
          ? {
              sessionId: activeSessionId,
              prompt: trimmed,
              template: options.template,
              locale: options.locale,
              ...(targetDeckPath ? { targetDeckPath } : {}),
              ...(typeof options.activeSlideIndex === 'number'
                ? { activeSlideIndex: options.activeSlideIndex }
                : {}),
            }
          : {
              sessionId: activeSessionId,
              prompt: [
                {
                  type: 'text',
                  text: options.activeDeckRel
                    ? `[Aimake Workspace Context] Active deck: ${options.activeDeckRel}, Active slide: ${(options.activeSlideIndex ?? 0) + 1}\n\n${trimmed}`
                    : trimmed,
                },
              ],
            };

      const rawResult = (await this.sendRpc('session/prompt', rpcParams, 120_000)) as Record<
        string,
        unknown
      >;

      const deckMarkdown =
        typeof rawResult?.deckMarkdown === 'string' ? rawResult.deckMarkdown : undefined;
      const status = String(rawResult?.stopReason ?? rawResult?.status ?? 'completed');

      let responseText = '';
      if (typeof rawResult?.message === 'string') {
        responseText = rawResult.message;
      } else if (deckMarkdown) {
        const slideCount = Array.isArray((rawResult?.deck as { slides?: unknown[] } | undefined)?.slides)
          ? (rawResult.deck as { slides: unknown[] }).slides.length
          : undefined;
        responseText = slideCount
          ? `已通过 Aimake ACP 生成 ${slideCount} 页分镜作品，可一键应用到左侧实时舞台。`
          : '已通过 Aimake ACP 生成分镜作品。';
      } else {
        responseText = `ACP 任务已完成（${status}）`;
      }

      if (deckMarkdown) {
        this.emit({
          type: 'deck',
          sessionId: activeSessionId,
          deckMarkdown,
          text: responseText,
        });
      }

      this.emit({
        type: 'complete',
        sessionId: activeSessionId,
        status,
        text: responseText,
      });

      return {
        ok: true,
        sessionId: activeSessionId,
        status,
        responseText,
        deckMarkdown,
        rawResult,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.emit({
        type: 'error',
        sessionId: activeSessionId,
        text: msg,
      });
      throw err;
    } finally {
      this.busy = false;
    }
  }

  async cancel(): Promise<boolean> {
    if (!this.proc || !this.sessionId) return false;
    const cancelledSessionId = this.sessionId;
    try {
      await this.sendRpc('session/cancel', { sessionId: cancelledSessionId }, 5_000);
      this.emit({
        type: 'status',
        sessionId: cancelledSessionId,
        status: 'cancelled',
        text: '已发送 session/cancel 取消当前任务',
      });
      if (this.provider === 'aimake') {
        // Built-in AcpServer permanently marks cancelled sessions as unusable.
        // Clear the cancelled sessionId and open a fresh session so subsequent prompts succeed.
        this.sessionId = null;
        this.busy = false;
        if (this.proc && !this.proc.killed && this.proc.exitCode === null) {
          try {
            const nextSession = (await this.sendRpc(
              'session/new',
              {
                cwd: this.workspaceDir || process.cwd(),
                mcpServers: [],
              },
              5_000
            )) as Record<string, unknown>;
            const nextSessionId = String(nextSession?.sessionId ?? '');
            if (nextSessionId) {
              this.sessionId = nextSessionId;
            }
          } catch {
            // Leave sessionId null so getStatus().connected is false and the next prompt reconnects.
          }
        }
      }
      return true;
    } catch {
      return false;
    }
  }

  async stop(): Promise<void> {
    const child = this.proc;
    this.proc = null;
    this.rl?.close();
    this.rl = null;
    this.busy = false;
    this.sessionId = null;
    this.protocolVersion = null;
    this.agentName = null;
    this.agentVersion = null;
    this.toolStartTimes.clear();
    this.toolNames.clear();
    this.rejectAllPending(new Error('ACP 会话已关闭'));

    if (!child || child.exitCode !== null) return;

    await new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      const timer = setTimeout(() => {
        try {
          child.kill('SIGKILL');
        } catch {
          // ignore
        }
        finish();
      }, 1200);

      child.once('exit', () => {
        clearTimeout(timer);
        finish();
      });

      try {
        child.kill('SIGTERM');
      } catch {
        clearTimeout(timer);
        finish();
      }
    });
  }

  private sendRaw(payload: Record<string, unknown>): void {
    if (!this.proc?.stdin || this.proc.stdin.destroyed) {
      throw new Error('ACP stdin 不可用');
    }
    this.proc.stdin.write(`${JSON.stringify(payload)}\n`);
  }

  private sendRpc(
    method: string,
    params: Record<string, unknown>,
    timeoutMs: number
  ): Promise<unknown> {
    const id = this.nextRpcId++;
    return new Promise<unknown>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`ACP RPC ${method} 超时 (${timeoutMs}ms)`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      try {
        this.sendRaw({ jsonrpc: '2.0', id, method, params });
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    });
  }

  private rejectAllPending(err: Error): void {
    for (const [id, entry] of this.pending) {
      clearTimeout(entry.timer);
      entry.reject(err);
      this.pending.delete(id);
    }
  }

  private handleStdoutLine(line: string): void {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(line) as Record<string, unknown>;
    } catch {
      return;
    }

    // 1. JSON-RPC Response to our pending request
    if (msg.id !== undefined && msg.method === undefined) {
      const id = Number(msg.id);
      const entry = this.pending.get(id);
      if (!entry) return;
      this.pending.delete(id);
      clearTimeout(entry.timer);
      if (msg.error && typeof msg.error === 'object') {
        const errObj = msg.error as { message?: string; code?: number };
        entry.reject(new Error(errObj.message || `ACP error ${errObj.code ?? ''}`));
      } else {
        entry.resolve(msg.result);
      }
      return;
    }

    // 2. Server-to-Client Request (e.g. session/request_permission)
    if (msg.id !== undefined && typeof msg.method === 'string') {
      this.handleServerRequest(msg.id, msg.method, (msg.params ?? {}) as Record<string, unknown>);
      return;
    }

    // 3. Server-to-Client Notification (e.g. session/update)
    if (typeof msg.method === 'string') {
      this.handleNotification(msg.method, (msg.params ?? {}) as Record<string, unknown>);
    }
  }

  private handleServerRequest(
    id: unknown,
    method: string,
    params: Record<string, unknown>
  ): void {
    if (method === 'session/request_permission') {
      const options = Array.isArray(params.options)
        ? (params.options as Array<{ optionId?: string; kind?: string }>)
        : [];
      const allowOption =
        options.find((o) => o.kind === 'allow_once' || o.kind === 'allow_always') ?? options[0];

      const toolCall = params.toolCall as { toolCallId?: string; title?: string } | undefined;
      const toolName = String(toolCall?.title ?? params.action ?? 'workspace');
      const desc = String(toolCall?.title ?? params.description ?? params.action ?? 'workspace');

      if (this.autoApprovePermissions) {
        this.emit({
          type: 'approval',
          sessionId: this.sessionId || undefined,
          toolCallId: toolCall?.toolCallId ? String(toolCall.toolCallId) : undefined,
          toolName,
          status: 'approved',
          text: `已授权工作区操作：${desc}`,
        });
        try {
          this.sendRaw({
            jsonrpc: '2.0',
            id,
            result: allowOption?.optionId
              ? { outcome: { outcome: 'selected', optionId: allowOption.optionId } }
              : { granted: true },
          });
        } catch {
          // ignore
        }
      } else {
        this.emit({
          type: 'approval',
          sessionId: this.sessionId || undefined,
          toolCallId: toolCall?.toolCallId ? String(toolCall.toolCallId) : undefined,
          toolName,
          status: 'denied',
          text: `已默认拦截敏感权限请求：${desc}`,
        });
        try {
          this.sendRaw({
            jsonrpc: '2.0',
            id,
            result: { outcome: { outcome: 'cancelled' } },
          });
        } catch {
          // ignore
        }
      }
      return;
    }

    try {
      this.sendRaw({
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not implemented by studio bridge: ${method}` },
      });
    } catch {
      // ignore
    }
  }

  private handleNotification(method: string, params: Record<string, unknown>): void {
    if (method !== 'session/update') return;

    const sessionId =
      typeof params.sessionId === 'string' ? params.sessionId : this.sessionId || undefined;

    // Shape A: Standard ACP spec nested `update` object
    const nested = params.update as Record<string, unknown> | undefined;
    if (nested && typeof nested === 'object') {
      const updateKind = String(nested.sessionUpdate ?? '');
      if (updateKind === 'agent_thought_chunk') {
        const content = nested.content as { text?: string } | undefined;
        if (content?.text) {
          this.emit({
            type: 'reasoning',
            sessionId,
            text: content.text,
          });
        }
        return;
      }
      if (updateKind === 'agent_message_chunk') {
        const content = nested.content as { text?: string } | undefined;
        if (content?.text) {
          this.emit({
            type: 'chunk',
            sessionId,
            text: content.text,
          });
        }
        return;
      }
      if (updateKind === 'tool_call' || updateKind === 'tool_call_update') {
        const toolCallId = String(nested.toolCallId ?? nested.id ?? `tool-${this.eventSeq + 1}`);
        const explicitName = nested.title ?? nested.name;
        if (explicitName) {
          this.toolNames.set(toolCallId, String(explicitName));
        }
        const resolvedToolName = this.toolNames.get(toolCallId) ?? toolCallId;
        const rawStatus = typeof nested.status === 'string' ? nested.status : undefined;
        const status =
          rawStatus ?? (updateKind === 'tool_call' ? 'in_progress' : 'completed');

        let durationMs: number | undefined;
        if (status === 'in_progress' || status === 'pending' || status === 'running') {
          if (!this.toolStartTimes.has(toolCallId)) {
            this.toolStartTimes.set(toolCallId, Date.now());
          }
        } else {
          const startedAt = this.toolStartTimes.get(toolCallId);
          if (startedAt) {
            durationMs = Math.max(0, Date.now() - startedAt);
          }
        }

        const toolInput = nested.rawInput ?? nested.input ?? nested.arguments;
        const toolOutput = nested.rawOutput ?? nested.output ?? nested.content;

        this.emit({
          type: 'tool',
          sessionId,
          toolCallId,
          toolName: resolvedToolName,
          status,
          toolInput,
          toolOutput,
          durationMs,
          text: String(nested.title ?? this.toolNames.get(toolCallId) ?? nested.status ?? '执行工作区工具…'),
        });
        return;
      }
    }

    // Shape B: Aimake built-in ACP notification `{ status, progress, message, chunk, deckMarkdown }`
    if (typeof params.chunk === 'string' && params.chunk) {
      this.emit({
        type: 'chunk',
        sessionId,
        text: params.chunk,
      });
    }
    if (typeof params.deckMarkdown === 'string' && params.deckMarkdown) {
      this.emit({
        type: 'deck',
        sessionId,
        deckMarkdown: params.deckMarkdown,
        text: typeof params.message === 'string' ? params.message : '已生成最新分镜 Markdown',
      });
      return;
    }
    if (typeof params.message === 'string' && params.message) {
      this.emit({
        type: 'status',
        sessionId,
        status: typeof params.status === 'string' ? params.status : undefined,
        progress: typeof params.progress === 'number' ? params.progress : undefined,
        text: params.message,
      });
    }
  }
}
