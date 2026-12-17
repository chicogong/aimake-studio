import fs from 'node:fs/promises';
import path from 'node:path';
import type { PublishHandoffItemV2, PublishMode } from '../../jobs/job-bus.js';
import { sanitizeContentForPR } from '../../sanitizer/pr-sanitizer.js';
import type { PreflightReport, ValidationIssue } from './types.js';

const CREDENTIAL_PATTERN = /\b(sk-[a-zA-Z0-9]{16,}|ghp_[a-zA-Z0-9]{20,}|xoxb-[a-zA-Z0-9-]+|AIza[0-9A-Za-z_-]{20,})\b/;

async function resolveVerifiedMediaFile(
  rawPath: string,
  jobDir: string,
  workspaceDir: string
): Promise<{ ok: true; absPath: string } | { ok: false; issue: ValidationIssue }> {
  const candidates = path.isAbsolute(rawPath)
    ? [path.resolve(rawPath)]
    : [path.resolve(jobDir, rawPath), path.resolve(workspaceDir, rawPath)];

  for (const candidate of candidates) {
    try {
      const stat = await fs.stat(candidate);
      if (stat.isFile()) {
        return { ok: true, absPath: candidate };
      }
    } catch {
      // try next candidate
    }
  }
  return {
    ok: false,
    issue: {
      severity: 'error',
      code: 'MEDIA_FILE_MISSING',
      message: `Referenced asset not found: ${rawPath}`,
    },
  };
}

export async function runPublishPreflight(
  item: PublishHandoffItemV2,
  opts: {
    jobDir: string;
    workspaceDir: string;
    mode: PublishMode;
    confirm: boolean;
  }
): Promise<PreflightReport> {
  const issues: ValidationIssue[] = [];
  const combinedCopy = [
    item.copy.title,
    item.copy.body,
    item.copy.pinnedComment || '',
    ...(item.copy.threadPosts || []),
    ...(item.copy.tags || []),
  ].join('\n');

  const sanitized = sanitizeContentForPR(combinedCopy);
  if (!sanitized.clean) {
    for (const finding of sanitized.findings) {
      issues.push({
        severity: 'error',
        code: 'PRIVACY_OR_SECRET_LEAK',
        message: `Outgoing copy blocked by pre-flight sanitizer (${finding.type}: ${finding.originalPreview}). Clean private paths/secrets before publishing.`,
      });
    }
  }
  if (CREDENTIAL_PATTERN.test(combinedCopy)) {
    issues.push({
      severity: 'error',
      code: 'CREDENTIAL_PATTERN_DETECTED',
      message: 'Outgoing copy matches a credential token pattern and was blocked.',
    });
  }

  if (!item.copy.title.trim() && !item.copy.body.trim()) {
    issues.push({
      severity: 'error',
      code: 'EMPTY_COPY',
      message: `Channel "${item.channel}" has empty title and body.`,
    });
  }

  const resolvedFiles: string[] = [];
  for (const rel of item.files || []) {
    const res = await resolveVerifiedMediaFile(rel, opts.jobDir, opts.workspaceDir);
    if (res.ok) resolvedFiles.push(res.absPath);
    else issues.push(res.issue);
  }

  const resolvedVideoFiles: string[] = [];
  for (const rel of item.videoFiles || []) {
    const res = await resolveVerifiedMediaFile(rel, opts.jobDir, opts.workspaceDir);
    if (res.ok) resolvedVideoFiles.push(res.absPath);
    else issues.push(res.issue);
  }

  const hasError = issues.some((i) => i.severity === 'error');
  const requiresConfirmation = opts.mode === 'api_auto' && !opts.confirm;

  return {
    ok: !hasError,
    requiresConfirmation,
    issues,
    redactedCount: sanitized.redactedCount,
    resolvedFiles,
    resolvedVideoFiles,
  };
}
