import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

interface ConnectedDevice {
  serial: string;
  model?: string;
  isWireless: boolean;
}

interface MdnsMatch {
  instance: string;
  hostPort: string;
}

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

function listConnectedDevices(adb: string): ConnectedDevice[] {
  const res = spawnSync(adb, ['devices', '-l'], { encoding: 'utf8' });
  if (res.status !== 0 || !res.stdout) {
    return [];
  }

  const devices: ConnectedDevice[] = [];
  for (const rawLine of res.stdout.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('List of devices attached')) continue;

    const parts = line.split(/\s+/);
    const serial = parts[0];
    const state = parts[1];
    if (!serial || state !== 'device') continue;

    const modelToken = parts.find((part) => part.startsWith('model:'));
    const model = modelToken ? modelToken.slice('model:'.length) : undefined;
    const isWireless = serial.includes('_adb-tls-connect._tcp') || isHostPort(serial);
    devices.push({ serial, model, isWireless });
  }

  return devices;
}

function discoverMdnsMatch(adb: string, ip: string): MdnsMatch | null {
  const mdns = spawnSync(adb, ['mdns', 'services'], { encoding: 'utf8' });
  if (mdns.status !== 0 || !mdns.stdout) {
    return null;
  }

  const pattern = new RegExp(`${escapeRegExp(ip)}:(\\d+)`);
  for (const rawLine of mdns.stdout.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || !line.includes('_adb-tls-connect._tcp')) continue;

    const match = pattern.exec(line);
    if (!match?.[1]) continue;

    const [instance] = line.split(/\s+/);
    if (instance) {
      return { instance, hostPort: `${ip}:${match[1]}` };
    }
  }

  return null;
}

function tryConnectAdb(
  adb: string,
  target: string
): { ok: boolean; output: string; status: number } {
  const result = spawnSync(adb, ['connect', target], { encoding: 'utf8' });
  const stdout = result.stdout?.trim() ?? '';
  const stderr = result.stderr?.trim() ?? '';
  const output = [stdout, stderr].filter(Boolean).join('\n');
  const ok = !result.error && result.status === 0 && !/failed|cannot|unable/i.test(output);

  return {
    ok,
    output: result.error ? String(result.error) : output,
    status: result.status ?? 1,
  };
}

function resolveDeviceSerial(adb: string, rawTarget: string): string {
  const connectedDevices = listConnectedDevices(adb);

  if (rawTarget.toLowerCase() === 'auto') {
    const wirelessDevices = connectedDevices.filter((device) => device.isWireless);
    const candidates = wirelessDevices.length > 0 ? wirelessDevices : connectedDevices;

    if (candidates.length === 1) {
      return candidates[0].serial;
    }

    if (candidates.length > 1) {
      console.error('Multiple online Android devices found:');
      for (const device of candidates) {
        console.error(`  - ${device.serial}${device.model ? ` (${device.model})` : ''}`);
      }
      console.error('Specify a specific serial or model in ANDROID_ADB_TARGET.');
      process.exit(1);
    }

    console.error('No online Android device found via adb.');
    console.error('Make sure Wireless debugging is enabled and paired on the same Wi-Fi network.');
    process.exit(1);
  }

  const targetLower = rawTarget.toLowerCase();
  const directMatch = connectedDevices.find(
    (device) =>
      device.serial === rawTarget ||
      device.serial.startsWith(rawTarget) ||
      device.model?.toLowerCase() === targetLower
  );
  if (directMatch) {
    return directMatch.serial;
  }

  if (isIpv4(rawTarget)) {
    const mdnsMatch = discoverMdnsMatch(adb, rawTarget);
    if (mdnsMatch) {
      const existingMdns = connectedDevices.find((device) =>
        device.serial.startsWith(`${mdnsMatch.instance}.`)
      );
      if (existingMdns) {
        return existingMdns.serial;
      }

      console.log(`Connecting via adb to ${mdnsMatch.hostPort}...`);
      const connectRes = tryConnectAdb(adb, mdnsMatch.hostPort);
      if (!connectRes.ok) {
        if (connectRes.output) console.error(connectRes.output);
        console.error(`Could not connect to Android device at ${mdnsMatch.hostPort}.`);
        process.exit(connectRes.status || 1);
      }
      if (connectRes.output) console.log(connectRes.output);
      return mdnsMatch.hostPort;
    }

    const fallbackHostPort = `${rawTarget}:5555`;
    console.log(`Connecting via adb to ${fallbackHostPort}...`);
    const connectRes = tryConnectAdb(adb, fallbackHostPort);
    if (connectRes.ok) {
      if (connectRes.output) console.log(connectRes.output);
      return fallbackHostPort;
    }

    const wirelessDevices = connectedDevices.filter((device) =>
      device.serial.includes('_adb-tls-connect._tcp')
    );
    if (wirelessDevices.length === 1) {
      const fallback = wirelessDevices[0];
      console.log(
        `Direct connection to ${fallbackHostPort} failed; using paired wireless device ${fallback.model ?? fallback.serial}.`
      );
      return fallback.serial;
    }

    if (connectRes.output) console.error(connectRes.output);
    console.error(`Could not connect to Android device at ${fallbackHostPort}.`);
    process.exit(connectRes.status || 1);
  }

  if (isHostPort(rawTarget)) {
    console.log(`Connecting via adb to ${rawTarget}...`);
    const connectRes = tryConnectAdb(adb, rawTarget);
    if (!connectRes.ok) {
      if (connectRes.output) console.error(connectRes.output);
      console.error(`Could not connect to Android device at ${rawTarget}.`);
      process.exit(connectRes.status || 1);
    }
    if (connectRes.output) console.log(connectRes.output);
    return rawTarget;
  }

  return rawTarget;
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
      'Set ANDROID_ADB_TARGET in your gitignored .env file (auto, IP, IP:port, model, or adb serial).'
    );
    process.exit(1);
  }

  const adb = resolveAdbPath();
  const deviceSerial = resolveDeviceSerial(adb, rawTarget);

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
