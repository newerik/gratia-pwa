import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

function resolveAdbPath(): string {
  const adbName = process.platform === 'win32' ? 'adb.exe' : 'adb';
  const home = os.homedir();
  const sdkCandidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    path.join(home, 'Library', 'Android', 'sdk'),
    path.join(home, 'Android', 'Sdk'),
  ].filter((candidate): candidate is string => Boolean(candidate));

  for (const sdkDir of sdkCandidates) {
    const candidate = path.join(sdkDir, 'platform-tools', adbName);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return 'adb';
}

function isIpv4(value: string): boolean {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(value);
}

function isHostPort(value: string): boolean {
  return /^[^:\s]+:\d+$/.test(value);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function discoverTlsPort(adb: string, ip: string): string | null {
  const mdns = spawnSync(adb, ['mdns', 'services'], { encoding: 'utf8' });
  if (mdns.status !== 0 || !mdns.stdout) {
    return null;
  }

  const pattern = new RegExp(`${escapeRegExp(ip)}:(\\d+)`);
  const lines = mdns.stdout.split(/\r?\n/);
  for (const line of lines) {
    if (!line.includes('_adb-tls-connect._tcp')) continue;
    const match = pattern.exec(line);
    if (match?.[1]) {
      return match[1];
    }
  }

  return null;
}

function connectAdb(adb: string, target: string): void {
  console.log(`Connecting via adb to ${target}...`);
  const result = spawnSync(adb, ['connect', target], { encoding: 'utf8' });
  const stdout = result.stdout?.trim() ?? '';
  const stderr = result.stderr?.trim() ?? '';
  const combinedOutput = [stdout, stderr].filter(Boolean).join('\n');

  if (stdout) console.log(stdout);
  if (stderr) console.error(stderr);

  if (result.error) {
    console.error('Failed to run adb connect:', result.error);
    process.exit(1);
  }

  if (result.status !== 0 || /failed|cannot|unable/i.test(combinedOutput)) {
    console.error(`Could not connect to Android device at ${target}.`);
    process.exit(result.status || 1);
  }
}

function run(): void {
  const args = process.argv.slice(2);
  const isDebug = args.includes('--debug');
  const cliTarget = args.find((arg) => !arg.startsWith('-'));

  const pkgPath = path.resolve(import.meta.dirname!, '../package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { version?: string };
  if (!pkg.version) {
    console.error('Could not read app version from package.json.');
    process.exit(1);
  }

  const suffix = isDebug ? '-debug' : '';
  const apkPath = path.resolve(
    import.meta.dirname!,
    `../dist-android/Gratia-v${pkg.version}${suffix}.apk`
  );

  if (!fs.existsSync(apkPath)) {
    console.error(`APK not found: ${apkPath}`);
    console.error('Please run "pnpm tauri:android:apk" first.');
    process.exit(1);
  }

  const rawTarget = cliTarget || process.env.ANDROID_ADB_TARGET?.trim();
  if (!rawTarget) {
    console.error('Missing ANDROID_ADB_TARGET.');
    console.error(
      'Set ANDROID_ADB_TARGET in your gitignored .env file (IP, IP:port, or adb device serial).'
    );
    process.exit(1);
  }

  const adb = resolveAdbPath();
  let deviceSerial = rawTarget;

  if (isIpv4(rawTarget)) {
    const tlsPort = discoverTlsPort(adb, rawTarget);
    const connectTarget = tlsPort ? `${rawTarget}:${tlsPort}` : `${rawTarget}:5555`;
    connectAdb(adb, connectTarget);
    deviceSerial = connectTarget;
  } else if (isHostPort(rawTarget)) {
    connectAdb(adb, rawTarget);
    deviceSerial = rawTarget;
  }

  console.log(`Installing ${path.basename(apkPath)} to ${deviceSerial}...`);
  const installResult = spawnSync(adb, ['-s', deviceSerial, 'install', '-r', apkPath], {
    stdio: 'inherit',
  });

  if (installResult.error) {
    console.error('Failed to run adb install:', installResult.error);
    process.exit(1);
  }

  if (installResult.status !== 0) {
    process.exit(installResult.status ?? 1);
  }

  console.log('Install complete!');
}

run();
