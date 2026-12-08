import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const ROOT_DIR = path.resolve(path.dirname(SCRIPT_PATH), '..');
const FAVICON_PATH = path.join(ROOT_DIR, 'public', 'favicon.svg');
const DEFAULT_BG_COLOR = '#63147a';

const SENTINEL_OUTPUTS = [
  path.join(ROOT_DIR, 'src-tauri', 'icons', 'icon.png'),
  path.join(ROOT_DIR, 'src-tauri', 'icons', '32x32.png'),
  path.join(ROOT_DIR, 'src-tauri', 'icons', '128x128.png'),
  path.join(ROOT_DIR, 'src-tauri', 'icons', '128x128@2x.png'),
  path.join(ROOT_DIR, 'src-tauri', 'icons', 'icon.icns'),
  path.join(ROOT_DIR, 'src-tauri', 'icons', 'icon.ico'),
  path.join(
    ROOT_DIR,
    'src-tauri',
    'gen',
    'android',
    'app',
    'src',
    'main',
    'res',
    'mipmap-anydpi-v26',
    'ic_launcher.xml'
  ),
  path.join(
    ROOT_DIR,
    'src-tauri',
    'gen',
    'android',
    'app',
    'src',
    'main',
    'res',
    'mipmap-xxxhdpi',
    'ic_launcher_foreground.png'
  ),
  path.join(
    ROOT_DIR,
    'src-tauri',
    'gen',
    'android',
    'app',
    'src',
    'main',
    'res',
    'mipmap-xxxhdpi',
    'ic_launcher_background.png'
  ),
  path.join(
    ROOT_DIR,
    'src-tauri',
    'gen',
    'android',
    'app',
    'src',
    'main',
    'res',
    'mipmap-xxxhdpi',
    'ic_launcher_monochrome.png'
  ),
];

function extractRequired(source: string, pattern: RegExp, label: string): string {
  const match = pattern.exec(source);
  if (!match?.[0]) {
    throw new Error(`Could not extract ${label} from ${FAVICON_PATH}`);
  }
  return match[0];
}

function extractBgStopColor(defsBlock: string): string {
  const bgGradientMatch = /<linearGradient[^>]*id="bg"[^>]*>([\s\S]*?)<\/linearGradient>/.exec(
    defsBlock
  );
  if (!bgGradientMatch?.[1]) {
    return DEFAULT_BG_COLOR;
  }

  const stopColors = Array.from(
    bgGradientMatch[1].matchAll(/<stop[^>]*stop-color="([^"]+)"[^>]*\/?>/g),
    (match) => match[1]
  );

  return stopColors[1] ?? stopColors[0] ?? DEFAULT_BG_COLOR;
}

function extractBackgroundRects(svgSource: string): string {
  const clipGroupMatch = /<g\s+clip-path="url\(#clip\)"[^>]*>([\s\S]*?)<\/g>\s*<\/svg>/.exec(
    svgSource
  );
  const searchScope = clipGroupMatch?.[1] ?? svgSource;
  const withoutEmblemGroup = searchScope.replace(/<g\s+transform="[^"]*"[\s\S]*?<\/g>/g, '');
  const rects = Array.from(
    withoutEmblemGroup.matchAll(/<rect\b[^>]*\/?>/g),
    (match) => `  ${match[0].trim()}`
  );

  if (rects.length === 0) {
    throw new Error(`Could not extract background <rect> elements from ${FAVICON_PATH}`);
  }

  return rects.join('\n');
}

function buildAndroidBackgroundSvg(defsBlock: string, bgRects: string): string {
  return `<svg version="1.1" xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
  ${defsBlock}
${bgRects}
</svg>
`;
}

function buildAndroidForegroundSvg(defsBlock: string, emblemPath: string): string {
  return `<svg version="1.1" xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
  ${defsBlock}
  <g transform="translate(96 96) scale(0.52)">
    ${emblemPath}
  </g>
</svg>
`;
}

function buildAndroidMonochromeSvg(emblemPath: string): string {
  const monoPath = emblemPath.replace(/fill="[^"]*"/, 'fill="#ffffff"');
  const pathWithFill = monoPath.includes('fill=')
    ? monoPath
    : monoPath.replace('<path', '<path fill="#ffffff"');

  return `<svg version="1.1" xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
  <g transform="translate(96 96) scale(0.52)">
    ${pathWithFill}
  </g>
</svg>
`;
}

function areIconsFresh(): boolean {
  if (!fs.existsSync(FAVICON_PATH)) {
    return false;
  }

  const sourceMtime = Math.max(fs.statSync(FAVICON_PATH).mtimeMs, fs.statSync(SCRIPT_PATH).mtimeMs);

  return SENTINEL_OUTPUTS.every((outputPath) => {
    if (!fs.existsSync(outputPath)) {
      return false;
    }
    return fs.statSync(outputPath).mtimeMs >= sourceMtime;
  });
}

export function syncTauriIcons(options?: { force?: boolean; env?: NodeJS.ProcessEnv }): void {
  if (!fs.existsSync(FAVICON_PATH)) {
    throw new Error(`Missing source favicon at ${FAVICON_PATH}`);
  }

  if (!options?.force && areIconsFresh()) {
    return;
  }

  const svgSource = fs.readFileSync(FAVICON_PATH, 'utf8');
  const defsBlock = extractRequired(svgSource, /<defs>[\s\S]*?<\/defs>/, '<defs> block');
  const emblemPath = extractRequired(
    svgSource,
    /<g\s+transform="[^"]*"[^>]*>\s*(<path\b[\s\S]*?\/>)\s*<\/g>/,
    'emblem <path>'
  );
  const emblemPathOnly = extractRequired(emblemPath, /<path\b[\s\S]*?\/>/, 'emblem <path>');
  const bgRects = extractBackgroundRects(svgSource);
  const bgColor = extractBgStopColor(defsBlock);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gratia-tauri-icons-'));

  try {
    const defaultSvgPath = path.join(tmpDir, 'favicon.svg');
    const androidBgPath = path.join(tmpDir, 'android-bg.svg');
    const androidFgPath = path.join(tmpDir, 'android-fg.svg');
    const androidMonoPath = path.join(tmpDir, 'android-monochrome.svg');
    const manifestPath = path.join(tmpDir, 'icon-manifest.json');

    fs.writeFileSync(defaultSvgPath, svgSource, 'utf8');
    fs.writeFileSync(androidBgPath, buildAndroidBackgroundSvg(defsBlock, bgRects), 'utf8');
    fs.writeFileSync(androidFgPath, buildAndroidForegroundSvg(defsBlock, emblemPathOnly), 'utf8');
    fs.writeFileSync(androidMonoPath, buildAndroidMonochromeSvg(emblemPathOnly), 'utf8');

    const manifest = {
      default: 'favicon.svg',
      bg_color: bgColor,
      android_bg: 'android-bg.svg',
      android_fg: 'android-fg.svg',
      android_fg_scale: 100,
      android_monochrome: 'android-monochrome.svg',
    };
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

    const tauriBin = path.join(
      ROOT_DIR,
      'node_modules',
      '.bin',
      process.platform === 'win32' ? 'tauri.cmd' : 'tauri'
    );

    const result = spawnSync(tauriBin, ['icon', manifestPath], {
      cwd: ROOT_DIR,
      stdio: 'inherit',
      env: options?.env ?? process.env,
      shell: process.platform === 'win32',
    });

    if (result.error) {
      throw result.error;
    }

    if (result.status !== 0) {
      process.exit(result.status ?? 1);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === SCRIPT_PATH) {
  syncTauriIcons({ force: true });
}
