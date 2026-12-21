const { execFileSync } = require('child_process');
const path = require('path');

/**
 * Resolves the active Git commit hash for GET /health.
 * Priority:
 *   1. GIT_COMMIT environment variable
 *   2. RENDER_GIT_COMMIT (automatically set by Render during deploys)
 *   3. Local `git rev-parse --short HEAD`
 * Falls back to "uncommitted" when no commit exists yet.
 */
function getGitCommit() {
  const envCommit = process.env.GIT_COMMIT || process.env.RENDER_GIT_COMMIT;
  if (envCommit && envCommit.trim()) {
    return envCommit.trim().slice(0, 12);
  }

  try {
    const repoRoot = path.resolve(__dirname, '..', '..');
    const hash = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();

    return hash || 'uncommitted';
  } catch {
    return 'uncommitted';
  }
}

module.exports = { getGitCommit };
