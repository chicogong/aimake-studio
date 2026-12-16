import { spawn, type ChildProcess } from 'node:child_process';
import fsSync from 'node:fs';
import net from 'node:net';
import path from 'node:path';

export type TerminalPresetId = 'shell' | 'opencode' | 'codex';

export interface TerminalPresetInfo {
  id: TerminalPresetId;
  label: string;
  description: string;
  available: boolean;
  binaryPath: string | null;
}

export interface EmbeddedTerminalStatus {
  running: boolean;
  mode: 'ttyd' | 'exec-fallback';
  ttydAvailable: boolean;
  ttydPath: string | null;
  preset: TerminalPresetId | null;
  url: string | null;
  port: number | null;
  pid: number | null;
  workspaceDir: string | null;
  startedAt: string | null;
  presets: TerminalPresetInfo[];
}

export interface WorkspaceExecResult {
  ok: boolean;
  command: string;
  cwd: string;
  exitCode: number | null;
  signal: string | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
  durationMs: number;
}

const MAX_EXEC_OUTPUT_BYTES = 128 * 1024;
const DEFAULT_EXEC_TIMEOUT_MS = 20_000;

function extraSearchDirs(): string[] {
  const dirs = new Set<string>();
  const envPath = process.env.PATH || '';
  for (const part of envPath.split(path.delimiter)) {
    if (part.trim()) dirs.add(part.trim());
  }
  for (const candidate of ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin']) {
    dirs.add(candidate);
  }
  return [...dirs];
}

export function resolveExecutable(name: string): string | null {
  if (!name) return null;
  if (path.isAbsolute(name)) {
    try {
      fsSync.accessSync(name, fsSync.constants.X_OK);
      return name;
    } catch {
      return null;
    }
  }
  for (const dir of extraSearchDirs()) {
    const full = path.join(dir, name);
    try {
      const stat = fsSync.statSync(full);
      if (stat.isFile()) {
        fsSync.accessSync(full, fsSync.constants.X_OK);
        return full;
      }
    } catch {
      // keep searching
    }
  }
  return null;
}

function resolveUserShell(): string {
  const envShell = process.env.SHELL;
  if (envShell && resolveExecutable(envShell)) return envShell;
  for (const candidate of ['/bin/zsh', '/bin/bash', '/bin/sh']) {
    if (resolveExecutable(candidate)) return candidate;
  }
  return '/bin/sh';
}

async function allocateLoopbackPort(): Promise<number> {
  return await new Promise<number>((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close((err) => {
        if (err) reject(err);
        else if (!port) reject(new Error('Failed to allocate ephemeral loopback port'));
        else resolve(port);
      });
    });
  });
}

async function waitForLoopbackPortReady(port: number, timeoutMs = 4000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const ready = await new Promise<boolean>((resolve) => {
      const socket = net.createConnection({ host: '127.0.0.1', port });
      socket.once('connect', () => {
        socket.destroy();
        resolve(true);
      });
      socket.once('error', () => {
        socket.destroy();
        resolve(false);
      });
    });
    if (ready) return true;
    await new Promise((r) => setTimeout(r, 90));
  }
  return false;
}

export class StudioTerminalBridge {
  private proc: ChildProcess | null = null;
  private activePreset: TerminalPresetId | null = null;
  private activePort: number | null = null;
  private activeWorkspaceDir: string | null = null;
  private startedAt: string | null = null;

  getPresets(): TerminalPresetInfo[] {
    const shellBin = resolveUserShell();
    const opencodeBin = resolveExecutable('opencode');
    const codexBin = resolveExecutable('codex');
    return [
      {
        id: 'shell',
        label: 'Shell (zsh)',
        description: '当前工作区交互式终端，可直接运行 aimake / git / 脚本',
        available: Boolean(shellBin),
        binaryPath: shellBin,
      },
      {
        id: 'opencode',
        label: 'OpenCode',
        description: '在工坊右侧直接运行 OpenCode TUI 与画布实时联动',
        available: Boolean(opencodeBin),
        binaryPath: opencodeBin,
      },
      {
        id: 'codex',
        label: 'Codex',
        description: '在工坊右侧直接运行 Codex CLI 协作改稿',
        available: Boolean(codexBin),
        binaryPath: codexBin,
      },
    ];
  }

  getStatus(): EmbeddedTerminalStatus {
    const ttydPath = resolveExecutable('ttyd');
    const running = Boolean(this.proc && !this.proc.killed && this.proc.exitCode === null);
    return {
      running,
      mode: ttydPath ? 'ttyd' : 'exec-fallback',
      ttydAvailable: Boolean(ttydPath),
      ttydPath,
      preset: running ? this.activePreset : null,
      url: running && this.activePort ? `http://127.0.0.1:${this.activePort}` : null,
      port: running ? this.activePort : null,
      pid: running && this.proc?.pid ? this.proc.pid : null,
      workspaceDir: running ? this.activeWorkspaceDir : null,
      startedAt: running ? this.startedAt : null,
      presets: this.getPresets(),
    };
  }

  async start(
    workspaceDir: string,
    preset: TerminalPresetId = 'shell',
    options: { theme?: 'dark' | 'light' } = {}
  ): Promise<EmbeddedTerminalStatus> {
    const resolvedWs = path.resolve(workspaceDir);
    const ttydPath = resolveExecutable('ttyd');
    if (!ttydPath) {
      throw new Error('本机未检测到 ttyd（可执行 brew install ttyd 安装），已提供内置命令执行模式');
    }

    // Reuse existing session if identical workspace & preset
    if (
      this.proc &&
      !this.proc.killed &&
      this.proc.exitCode === null &&
      this.activePreset === preset &&
      this.activeWorkspaceDir === resolvedWs &&
      this.activePort
    ) {
      return this.getStatus();
    }

    await this.stop();

    const presetInfo = this.getPresets().find((p) => p.id === preset);
    if (!presetInfo || !presetInfo.available || !presetInfo.binaryPath) {
      throw new Error(`本机未检测到 ${preset} 可执行文件`);
    }

    const port = await allocateLoopbackPort();
    const isLight = options.theme === 'light';
    const xtermTheme = isLight
      ? JSON.stringify({
          background: '#fafaf8',
          foreground: '#1e293b',
          cursor: '#4f46e5',
          selectionBackground: 'rgba(79,70,229,0.22)',
        })
      : JSON.stringify({
          background: '#111318',
          foreground: '#e2e8f0',
          cursor: '#818cf8',
          selectionBackground: 'rgba(129,140,248,0.28)',
        });

    const commandArgs: string[] =
      preset === 'opencode'
        ? [presetInfo.binaryPath, resolvedWs]
        : preset === 'codex'
          ? [presetInfo.binaryPath]
          : [presetInfo.binaryPath, '-l'];

    const ttydArgs = [
      '-p',
      String(port),
      '-i',
      '127.0.0.1',
      '-W',
      '-w',
      resolvedWs,
      '-T',
      'xterm-256color',
      '-t',
      'fontSize=13',
      '-t',
      'fontFamily=ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace',
      '-t',
      'rendererType=canvas',
      '-t',
      'disableLeaveAlert=true',
      '-t',
      `theme=${xtermTheme}`,
      ...commandArgs,
    ];

    const child = spawn(ttydPath, ttydArgs, {
      cwd: resolvedWs,
      stdio: ['ignore', 'ignore', 'pipe'],
      env: {
        ...process.env,
        TERM: 'xterm-256color',
        AIMAKE_WORKSPACE_DIR: resolvedWs,
      },
    });

    let stderrBuf = '';
    child.stderr?.on('data', (chunk: Buffer) => {
      if (stderrBuf.length < 2048) stderrBuf += chunk.toString('utf8');
    });

    child.once('exit', () => {
      if (this.proc === child) {
        this.proc = null;
        this.activePort = null;
        this.activePreset = null;
        this.activeWorkspaceDir = null;
        this.startedAt = null;
      }
    });

    this.proc = child;
    this.activePort = port;
    this.activePreset = preset;
    this.activeWorkspaceDir = resolvedWs;
    this.startedAt = new Date().toISOString();

    const ready = await waitForLoopbackPortReady(port, 4000);
    if (!ready || child.exitCode !== null) {
      await this.stop();
      throw new Error(
        `内嵌终端启动失败${stderrBuf.trim() ? `：${stderrBuf.trim().slice(0, 200)}` : ''}`
      );
    }

    return this.getStatus();
  }

  async stop(): Promise<void> {
    const child = this.proc;
    this.proc = null;
    this.activePort = null;
    this.activePreset = null;
    this.activeWorkspaceDir = null;
    this.startedAt = null;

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
      }, 1500);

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

  async execCommand(
    workspaceDir: string,
    command: string,
    timeoutMs = DEFAULT_EXEC_TIMEOUT_MS
  ): Promise<WorkspaceExecResult> {
    const trimmed = command.trim();
    if (!trimmed) {
      throw new Error('command is required');
    }
    const resolvedWs = path.resolve(workspaceDir);
    const shell = resolveUserShell();
    const started = Date.now();

    return await new Promise<WorkspaceExecResult>((resolve) => {
      const child = spawn(shell, ['-lc', trimmed], {
        cwd: resolvedWs,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: {
          ...process.env,
          AIMAKE_WORKSPACE_DIR: resolvedWs,
        },
      });

      let stdout = '';
      let stderr = '';
      let timedOut = false;

      const timer = setTimeout(() => {
        timedOut = true;
        try {
          child.kill('SIGTERM');
        } catch {
          // ignore
        }
        setTimeout(() => {
          if (child.exitCode === null) {
            try {
              child.kill('SIGKILL');
            } catch {
              // ignore
            }
          }
        }, 800);
      }, Math.max(1000, Math.min(60_000, timeoutMs)));

      child.stdout?.on('data', (chunk: Buffer) => {
        if (stdout.length < MAX_EXEC_OUTPUT_BYTES) {
          stdout += chunk.toString('utf8').slice(0, MAX_EXEC_OUTPUT_BYTES - stdout.length);
        }
      });

      child.stderr?.on('data', (chunk: Buffer) => {
        if (stderr.length < MAX_EXEC_OUTPUT_BYTES) {
          stderr += chunk.toString('utf8').slice(0, MAX_EXEC_OUTPUT_BYTES - stderr.length);
        }
      });

      child.once('error', (err) => {
        clearTimeout(timer);
        resolve({
          ok: false,
          command: trimmed,
          cwd: resolvedWs,
          exitCode: null,
          signal: null,
          stdout,
          stderr: stderr || err.message,
          timedOut,
          durationMs: Date.now() - started,
        });
      });

      child.once('close', (code, signal) => {
        clearTimeout(timer);
        resolve({
          ok: !timedOut && code === 0,
          command: trimmed,
          cwd: resolvedWs,
          exitCode: code,
          signal: signal ? String(signal) : null,
          stdout,
          stderr,
          timedOut,
          durationMs: Date.now() - started,
        });
      });
    });
  }
}
