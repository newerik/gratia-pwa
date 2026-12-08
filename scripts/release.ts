import { spawnSync } from 'node:child_process';
import path from 'node:path';

const env: NodeJS.ProcessEnv = { ...process.env };

if (!env.GITHUB_TOKEN) {
  const tokenResult = spawnSync('gh', ['auth', 'token'], { encoding: 'utf8' });
  const token = tokenResult.status === 0 ? tokenResult.stdout.trim() : '';
  if (token) {
    env.GITHUB_TOKEN = token;
  }
}

const releaseItBin = path.resolve(
  import.meta.dirname!,
  '../node_modules/.bin',
  process.platform === 'win32' ? 'release-it.cmd' : 'release-it'
);

const result = spawnSync(releaseItBin, process.argv.slice(2), {
  stdio: 'inherit',
  env,
  shell: process.platform === 'win32',
});

if (result.error) {
  console.error('Failed to run release-it:', result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
