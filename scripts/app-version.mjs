import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function safeExec(command) {
  try {
    return execSync(command, { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString('utf-8')
      .trim();
  } catch {
    return '';
  }
}

function formatUtcBuildId(date) {
  const pad = (n) => String(n).padStart(2, '0');
  const yyyy = date.getUTCFullYear();
  const mm = pad(date.getUTCMonth() + 1);
  const dd = pad(date.getUTCDate());
  const hh = pad(date.getUTCHours());
  const min = pad(date.getUTCMinutes());
  return `${yyyy}${mm}${dd}.${hh}${min}`;
}

export function getAppVersionInfo() {
  const pkgPath = path.resolve(process.cwd(), 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
  const baseParts = String(pkg.version || '1.0.0').split('.');
  const majorMinor = `${baseParts[0] || '1'}.${baseParts[1] || '0'}`;

  const now = new Date();
  const ciRun =
    process.env.GITHUB_RUN_NUMBER ||
    process.env.BUILD_NUMBER ||
    process.env.CI_PIPELINE_IID ||
    '';

  const commitCount = safeExec('git rev-list --count HEAD');
  const patchNumber = ciRun || commitCount || baseParts[2] || '0';

  const version =
    process.env.VITE_APP_VERSION?.trim() || `${majorMinor}.${patchNumber}`;

  const rawSha =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.CF_PAGES_COMMIT_SHA ||
    process.env.GITHUB_SHA ||
    safeExec('git rev-parse --short HEAD');
  const shortSha = rawSha ? rawSha.slice(0, 7) : '';

  const stamp = formatUtcBuildId(now);
  const buildId = shortSha ? `${stamp}-${shortSha}` : stamp;

  return {
    version,
    buildId,
    fullVersion: `${version}+${buildId}`,
    builtAt: now.toISOString(),
  };
}
