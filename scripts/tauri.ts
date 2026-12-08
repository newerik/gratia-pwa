import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { syncTauriIcons } from './sync-tauri-icons.ts';
import { syncVersion } from './sync-version.ts';

const home = os.homedir();
const env: NodeJS.ProcessEnv = { ...process.env };
const javaBinName = process.platform === 'win32' ? 'java.exe' : 'java';

if (!env.JAVA_HOME || !fs.existsSync(path.join(env.JAVA_HOME, 'bin', javaBinName))) {
  const javaCandidates = [
    path.join(home, '.local', 'jdk-21', 'Contents', 'Home'),
    path.join(home, '.local', 'jdk-21'),
    '/Applications/Android Studio.app/Contents/jbr/Contents/Home',
  ];
  const foundJava = javaCandidates.find((candidate) =>
    fs.existsSync(path.join(candidate, 'bin', javaBinName))
  );
  if (foundJava) {
    env.JAVA_HOME = foundJava;
  }
}

if (!env.ANDROID_HOME || !fs.existsSync(env.ANDROID_HOME)) {
  const androidCandidates = [
    env.ANDROID_SDK_ROOT,
    path.join(home, 'Library', 'Android', 'sdk'),
    path.join(home, 'Android', 'Sdk'),
  ].filter((candidate): candidate is string => Boolean(candidate));
  const foundAndroid = androidCandidates.find((candidate) => fs.existsSync(candidate));
  if (foundAndroid) {
    env.ANDROID_HOME = foundAndroid;
  }
}

if ((!env.NDK_HOME || !fs.existsSync(env.NDK_HOME)) && env.ANDROID_HOME) {
  const ndkRoot = path.join(env.ANDROID_HOME, 'ndk');
  if (fs.existsSync(ndkRoot)) {
    const versions = fs
      .readdirSync(ndkRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    const latestNdk = versions.at(-1);
    if (latestNdk) {
      env.NDK_HOME = path.join(ndkRoot, latestNdk);
    }
  }
}

const extraBins = [
  path.join(home, '.cargo', 'bin'),
  env.JAVA_HOME ? path.join(env.JAVA_HOME, 'bin') : undefined,
  env.ANDROID_HOME ? path.join(env.ANDROID_HOME, 'cmdline-tools', 'latest', 'bin') : undefined,
  env.ANDROID_HOME ? path.join(env.ANDROID_HOME, 'platform-tools') : undefined,
].filter((dir): dir is string => Boolean(dir) && fs.existsSync(dir));

const currentPathEntries = (env.PATH || '').split(path.delimiter).filter(Boolean);
const mergedPath = [...extraBins, ...currentPathEntries.filter((p) => !extraBins.includes(p))];
env.PATH = mergedPath.join(path.delimiter);

const args = process.argv.slice(2);
if (
  (args.includes('dev') || args.includes('build')) &&
  !args.includes('android-studio-script') &&
  !args.includes('icon')
) {
  syncVersion({ env });
  syncTauriIcons({ force: false, env });
}

const tauriBin = path.resolve(
  import.meta.dirname!,
  '../node_modules/.bin',
  process.platform === 'win32' ? 'tauri.cmd' : 'tauri'
);

const result = spawnSync(tauriBin, args, {
  stdio: 'inherit',
  env,
  shell: process.platform === 'win32',
});

if (result.error) {
  console.error('Failed to run Tauri CLI:', result.error);
  process.exit(1);
}

if (result.status === 0 && args.includes('build') && !args.includes('android-studio-script')) {
  const pkgPath = path.resolve(import.meta.dirname!, '../package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { version?: string };
  if (pkg.version) {
    const suffix = args.includes('--debug') ? '-debug' : '';
    const apkPath = path.resolve(
      import.meta.dirname!,
      `../dist-android/Gratia-v${pkg.version}${suffix}.apk`
    );
    if (fs.existsSync(apkPath)) {
      console.log(`\nAndroid APK ready: ${apkPath}`);
    }
  }
}

process.exit(result.status ?? 1);
