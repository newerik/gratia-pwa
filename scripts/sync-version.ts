import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const ROOT_DIR = path.resolve(path.dirname(SCRIPT_PATH), '..');
const PACKAGE_JSON_PATH = path.join(ROOT_DIR, 'package.json');
const CARGO_TOML_PATH = path.join(ROOT_DIR, 'src-tauri', 'Cargo.toml');
const CARGO_LOCK_PATH = path.join(ROOT_DIR, 'src-tauri', 'Cargo.lock');

function resolveCargoEnv(baseEnv?: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...(baseEnv ?? process.env) };
  const cargoBinDir = path.join(os.homedir(), '.cargo', 'bin');
  const currentEntries = (env.PATH || '').split(path.delimiter).filter(Boolean);

  if (fs.existsSync(cargoBinDir) && !currentEntries.includes(cargoBinDir)) {
    env.PATH = [cargoBinDir, ...currentEntries].join(path.delimiter);
  }

  return env;
}

function updateCargoTomlVersion(targetVersion: string): boolean {
  const cargoToml = fs.readFileSync(CARGO_TOML_PATH, 'utf8');
  const packageSectionPattern = /(\[package\][\s\S]*?^version\s*=\s*)"([^"]+)"/m;
  const match = packageSectionPattern.exec(cargoToml);

  if (!match?.[2]) {
    throw new Error(`Could not locate [package] version in ${CARGO_TOML_PATH}`);
  }

  if (match[2] === targetVersion) {
    return false;
  }

  const updated = cargoToml.replace(packageSectionPattern, `$1"${targetVersion}"`);
  fs.writeFileSync(CARGO_TOML_PATH, updated, 'utf8');
  return true;
}

function isCargoLockSynced(targetVersion: string): boolean {
  if (!fs.existsSync(CARGO_LOCK_PATH)) {
    return true;
  }

  const cargoLock = fs.readFileSync(CARGO_LOCK_PATH, 'utf8');
  const appBlockPattern = /\[\[package\]\]\r?\nname = "app"\r?\nversion = "([^"]+)"/;
  const match = appBlockPattern.exec(cargoLock);
  return match?.[1] === targetVersion;
}

export function syncVersion(options?: { env?: NodeJS.ProcessEnv }): void {
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8')) as { version?: string };
  if (!pkg.version) {
    throw new Error(`Missing version in ${PACKAGE_JSON_PATH}`);
  }

  const cargoTomlChanged = updateCargoTomlVersion(pkg.version);
  if (!cargoTomlChanged && isCargoLockSynced(pkg.version)) {
    return;
  }

  const cargoBin = process.platform === 'win32' ? 'cargo.exe' : 'cargo';
  const result = spawnSync(
    cargoBin,
    ['update', '-p', 'app', '--offline', '--manifest-path', CARGO_TOML_PATH],
    {
      cwd: ROOT_DIR,
      stdio: 'inherit',
      env: resolveCargoEnv(options?.env),
    }
  );

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === SCRIPT_PATH) {
  syncVersion();
}
