import type { ByoaExitCode } from '../jobs/byoa-handoff.js';
import { BYOA_EXIT_CODES, BYOA_SCHEMA_VERSION } from '../jobs/byoa-handoff.js';

export const CLI_SCHEMA_VERSION = BYOA_SCHEMA_VERSION;
export const CLI_EXIT_CODES = BYOA_EXIT_CODES;

export type CliPermissionLevel = 'read' | 'write-local' | 'external-side-effect';

export interface CliEnvelope<T = Record<string, unknown>> {
  schemaVersion: number;
  ok: boolean;
  exitCode: ByoaExitCode;
  command?: string;
  data?: T;
  warnings: string[];
  next: string[];
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface CliEnvelopeHelpers {
  printResult: (data: unknown, asJson?: boolean, humanSummary?: string) => void;
  CliError: new (message: string, exitCode?: any, details?: unknown) => Error;
}

/**
 * Project a plain object or array of objects to a caller-requested subset of fields.
 * Supports comma-separated field names (e.g. "id,title,status" or "workId,manuscriptState").
 * Keeps token usage tight when AI agents pipe CLI JSON output.
 */
export function projectFields<T>(value: T, fieldsSpec?: string): unknown {
  if (!fieldsSpec || !fieldsSpec.trim()) return value;
  const fields = fieldsSpec
    .split(',')
    .map((f) => f.trim())
    .filter(Boolean);
  if (fields.length === 0) return value;

  const pickOne = (item: unknown): unknown => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return item;
    const src = item as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const field of fields) {
      if (field.includes('.')) {
        const parts = field.split('.');
        let cur: unknown = src;
        for (const p of parts) {
          if (cur && typeof cur === 'object' && p in (cur as Record<string, unknown>)) {
            cur = (cur as Record<string, unknown>)[p];
          } else {
            cur = undefined;
            break;
          }
        }
        if (cur !== undefined) {
          out[field] = cur;
        }
      } else if (field in src) {
        out[field] = src[field];
      }
    }
    return out;
  };

  if (Array.isArray(value)) {
    return value.map(pickOne);
  }
  return pickOne(value);
}

export function okEnvelope<T>(
  data: T,
  options: {
    command?: string;
    warnings?: string[];
    next?: string[];
  } = {}
): CliEnvelope<T> {
  return {
    schemaVersion: CLI_SCHEMA_VERSION,
    ok: true,
    exitCode: CLI_EXIT_CODES.SUCCESS,
    ...(options.command ? { command: options.command } : {}),
    data,
    warnings: options.warnings ?? [],
    next: options.next ?? [],
  };
}

export function errEnvelope(
  code: string,
  message: string,
  exitCode: ByoaExitCode = CLI_EXIT_CODES.GENERAL_ERROR,
  options: {
    command?: string;
    warnings?: string[];
    next?: string[];
    details?: unknown;
  } = {}
): CliEnvelope<never> {
  return {
    schemaVersion: CLI_SCHEMA_VERSION,
    ok: false,
    exitCode,
    ...(options.command ? { command: options.command } : {}),
    warnings: options.warnings ?? [],
    next: options.next ?? [],
    error: {
      code,
      message,
      ...(options.details !== undefined ? { details: options.details } : {}),
    },
  };
}

export function emitCliEnvelope<T>(
  envelope: CliEnvelope<T>,
  asJson: boolean | undefined,
  humanSummary: string,
  helpers: CliEnvelopeHelpers
): void {
  if (!envelope.ok) {
    if (asJson) {
      process.stdout.write(`${JSON.stringify(envelope, null, 2)}\n`);
      process.exit(envelope.exitCode);
    }
    throw new helpers.CliError(
      envelope.error?.message || 'CLI operation failed',
      envelope.exitCode,
      envelope
    );
  }
  helpers.printResult(envelope, asJson, humanSummary);
  if (envelope.exitCode !== CLI_EXIT_CODES.SUCCESS) {
    process.exit(envelope.exitCode);
  }
}

export async function readStdinText(): Promise<string> {
  if (process.stdin.isTTY) return '';
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
  }
  return Buffer.concat(chunks).toString('utf8');
}
