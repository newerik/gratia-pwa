import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  APP_ICONS,
  DEFAULT_APP_ICON,
  ICON_PALETTES,
  type AppIconKey,
} from '../src/types/iconPalettes.ts';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const ROOT_DIR = path.resolve(path.dirname(SCRIPT_PATH), '..');
const FAVICON_PATH = path.join(ROOT_DIR, 'public', 'favicon.svg');
const ICON_PALETTES_PATH = path.join(ROOT_DIR, 'src', 'types', 'iconPalettes.ts');
const ANDROID_RES_DIR = path.join(
  ROOT_DIR,
  'src-tauri',
  'gen',
  'android',
  'app',
  'src',
  'main',
  'res'
);
const ANDROID_DRAWABLE_DIR = path.join(ANDROID_RES_DIR, 'drawable');
const ANDROID_MIPMAP_V26_DIR = path.join(ANDROID_RES_DIR, 'mipmap-anydpi-v26');
const ANDROID_MIPMAP_ANYDPI_DIR = path.join(ANDROID_RES_DIR, 'mipmap-anydpi');
const REDUNDANT_ANDROID_DENSITIES = [
  'mipmap-mdpi',
  'mipmap-hdpi',
  'mipmap-xhdpi',
  'mipmap-xxhdpi',
  'mipmap-xxxhdpi',
] as const;

const DESKTOP_SENTINEL_OUTPUTS = [
  path.join(ROOT_DIR, 'src-tauri', 'icons', 'icon.png'),
  path.join(ROOT_DIR, 'src-tauri', 'icons', '32x32.png'),
  path.join(ROOT_DIR, 'src-tauri', 'icons', '128x128.png'),
  path.join(ROOT_DIR, 'src-tauri', 'icons', '128x128@2x.png'),
  path.join(ROOT_DIR, 'src-tauri', 'icons', 'icon.icns'),
  path.join(ROOT_DIR, 'src-tauri', 'icons', 'icon.ico'),
];

const ANDROID_VECTOR_OUTPUTS = [
  path.join(ANDROID_DRAWABLE_DIR, 'ic_launcher_emblem_light.xml'),
  path.join(ANDROID_DRAWABLE_DIR, 'ic_launcher_emblem_dark.xml'),
  path.join(ANDROID_DRAWABLE_DIR, 'ic_launcher_emblem_mono.xml'),
  path.join(ANDROID_MIPMAP_V26_DIR, 'ic_launcher.xml'),
  path.join(ANDROID_MIPMAP_ANYDPI_DIR, 'ic_launcher.xml'),
  ...APP_ICONS.flatMap((icon) => [
    path.join(ANDROID_DRAWABLE_DIR, `ic_launcher_bg_${icon}.xml`),
    path.join(ANDROID_MIPMAP_V26_DIR, `ic_launcher_${icon}.xml`),
    path.join(ANDROID_MIPMAP_ANYDPI_DIR, `ic_launcher_${icon}.xml`),
  ]),
];

function extractEmblemPathData(svgSource: string): string {
  const emblemGroupMatch = /<g\s+transform="[^"]*"[^>]*>([\s\S]*?)<\/g>/.exec(svgSource);
  const searchScope = emblemGroupMatch?.[1] ?? svgSource;
  const pathDataMatch = /<path\b[^>]*\bd="([^"]+)"/.exec(searchScope);

  if (!pathDataMatch?.[1]) {
    throw new Error(`Could not extract emblem <path d="..."> from ${FAVICON_PATH}`);
  }

  return pathDataMatch[1].replace(/\s+/g, ' ').trim();
}

function toAndroidColor(hex: string, opacity = 1): string {
  const cleanHex = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleanHex)) {
    throw new Error(`Expected 6-digit hex color, got "${hex}"`);
  }

  const clampedOpacity = Math.max(0, Math.min(1, opacity));
  const alphaHex = Math.round(clampedOpacity * 255)
    .toString(16)
    .padStart(2, '0');

  return `#${alphaHex}${cleanHex}`.toUpperCase();
}

function buildEmblemGradientVectorXml(
  pathData: string,
  stops: readonly [string, string, string]
): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:aapt="http://schemas.android.com/aapt"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="400"
    android:viewportHeight="400">
  <group
      android:translateX="96"
      android:translateY="96"
      android:scaleX="0.52"
      android:scaleY="0.52">
    <path
        android:pathData="${pathData}"
        android:fillType="evenOdd">
      <aapt:attr name="android:fillColor">
        <gradient
            android:type="linear"
            android:startX="60"
            android:startY="40"
            android:endX="340"
            android:endY="360">
          <item android:offset="0.0" android:color="${toAndroidColor(stops[0])}" />
          <item android:offset="0.55" android:color="${toAndroidColor(stops[1])}" />
          <item android:offset="1.0" android:color="${toAndroidColor(stops[2])}" />
        </gradient>
      </aapt:attr>
    </path>
  </group>
</vector>
`;
}

function buildEmblemMonoVectorXml(pathData: string): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="400"
    android:viewportHeight="400">
  <group
      android:translateX="96"
      android:translateY="96"
      android:scaleX="0.52"
      android:scaleY="0.52">
    <path
        android:pathData="${pathData}"
        android:fillColor="#FFFFFFFF"
        android:fillType="evenOdd" />
  </group>
</vector>
`;
}

function buildBackgroundVectorXml(icon: AppIconKey): string {
  const palette = ICON_PALETTES[icon];
  const glowColor = toAndroidColor(palette.glow.color, palette.glow.opacity);

  return `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:aapt="http://schemas.android.com/aapt"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="400"
    android:viewportHeight="400">
  <path android:pathData="M0,0h400v400h-400z">
    <aapt:attr name="android:fillColor">
      <gradient
          android:type="linear"
          android:startX="60"
          android:startY="40"
          android:endX="340"
          android:endY="380">
        <item android:offset="0.0" android:color="${toAndroidColor(palette.bg[0])}" />
        <item android:offset="1.0" android:color="${toAndroidColor(palette.bg[1])}" />
      </gradient>
    </aapt:attr>
  </path>
  <path android:pathData="M0,0h400v400h-400z">
    <aapt:attr name="android:fillColor">
      <gradient
          android:type="radial"
          android:centerX="288"
          android:centerY="96"
          android:gradientRadius="208">
        <item android:offset="0.0" android:color="${glowColor}" />
        <item android:offset="1.0" android:color="#00000000" />
      </gradient>
    </aapt:attr>
  </path>
</vector>
`;
}

function buildAdaptiveIconXml(icon: AppIconKey): string {
  const { markVariant } = ICON_PALETTES[icon];
  return `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@drawable/ic_launcher_bg_${icon}" />
  <foreground android:drawable="@drawable/ic_launcher_emblem_${markVariant}" />
  <monochrome android:drawable="@drawable/ic_launcher_emblem_mono" />
</adaptive-icon>
`;
}

function buildLegacyLayerListXml(icon: AppIconKey): string {
  const { markVariant } = ICON_PALETTES[icon];
  return `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <item android:drawable="@drawable/ic_launcher_bg_${icon}" />
  <item android:drawable="@drawable/ic_launcher_emblem_${markVariant}" />
</layer-list>
`;
}

function removeRedundantAndroidLauncherPngs(): void {
  for (const densityDirName of REDUNDANT_ANDROID_DENSITIES) {
    const densityDir = path.join(ANDROID_RES_DIR, densityDirName);
    if (!fs.existsSync(densityDir)) {
      continue;
    }

    for (const entry of fs.readdirSync(densityDir)) {
      if (/^ic_launcher.*\.png$/.test(entry)) {
        fs.rmSync(path.join(densityDir, entry), { force: true });
      }
    }

    if (fs.readdirSync(densityDir).length === 0) {
      fs.rmdirSync(densityDir);
    }
  }

  fs.rmSync(path.join(ANDROID_RES_DIR, 'values', 'ic_launcher_background.xml'), { force: true });
}

function hasRedundantAndroidLauncherPngs(): boolean {
  return REDUNDANT_ANDROID_DENSITIES.some((densityDirName) => {
    const densityDir = path.join(ANDROID_RES_DIR, densityDirName);
    if (!fs.existsSync(densityDir)) {
      return false;
    }
    return fs.readdirSync(densityDir).some((entry) => /^ic_launcher.*\.png$/.test(entry));
  });
}

function writeAndroidVectorIcons(svgSource: string): void {
  const pathData = extractEmblemPathData(svgSource);

  fs.mkdirSync(ANDROID_DRAWABLE_DIR, { recursive: true });
  fs.mkdirSync(ANDROID_MIPMAP_V26_DIR, { recursive: true });
  fs.mkdirSync(ANDROID_MIPMAP_ANYDPI_DIR, { recursive: true });

  fs.writeFileSync(
    path.join(ANDROID_DRAWABLE_DIR, 'ic_launcher_emblem_light.xml'),
    buildEmblemGradientVectorXml(pathData, ICON_PALETTES.violet.mark),
    'utf8'
  );
  fs.writeFileSync(
    path.join(ANDROID_DRAWABLE_DIR, 'ic_launcher_emblem_dark.xml'),
    buildEmblemGradientVectorXml(pathData, ICON_PALETTES.yellow.mark),
    'utf8'
  );
  fs.writeFileSync(
    path.join(ANDROID_DRAWABLE_DIR, 'ic_launcher_emblem_mono.xml'),
    buildEmblemMonoVectorXml(pathData),
    'utf8'
  );

  for (const icon of APP_ICONS) {
    fs.writeFileSync(
      path.join(ANDROID_DRAWABLE_DIR, `ic_launcher_bg_${icon}.xml`),
      buildBackgroundVectorXml(icon),
      'utf8'
    );
    fs.writeFileSync(
      path.join(ANDROID_MIPMAP_V26_DIR, `ic_launcher_${icon}.xml`),
      buildAdaptiveIconXml(icon),
      'utf8'
    );
    fs.writeFileSync(
      path.join(ANDROID_MIPMAP_ANYDPI_DIR, `ic_launcher_${icon}.xml`),
      buildLegacyLayerListXml(icon),
      'utf8'
    );
  }

  fs.writeFileSync(
    path.join(ANDROID_MIPMAP_V26_DIR, 'ic_launcher.xml'),
    buildAdaptiveIconXml(DEFAULT_APP_ICON),
    'utf8'
  );
  fs.writeFileSync(
    path.join(ANDROID_MIPMAP_ANYDPI_DIR, 'ic_launcher.xml'),
    buildLegacyLayerListXml(DEFAULT_APP_ICON),
    'utf8'
  );
}

function areIconsFresh(): boolean {
  if (!fs.existsSync(FAVICON_PATH) || !fs.existsSync(ICON_PALETTES_PATH)) {
    return false;
  }

  if (hasRedundantAndroidLauncherPngs()) {
    return false;
  }

  const sourceMtime = Math.max(
    fs.statSync(FAVICON_PATH).mtimeMs,
    fs.statSync(ICON_PALETTES_PATH).mtimeMs,
    fs.statSync(SCRIPT_PATH).mtimeMs
  );

  const allOutputs = [...DESKTOP_SENTINEL_OUTPUTS, ...ANDROID_VECTOR_OUTPUTS];
  return allOutputs.every((outputPath) => {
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
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gratia-tauri-icons-'));

  try {
    const defaultSvgPath = path.join(tmpDir, 'favicon.svg');
    const manifestPath = path.join(tmpDir, 'icon-manifest.json');

    fs.writeFileSync(defaultSvgPath, svgSource, 'utf8');

    const manifest = {
      default: 'favicon.svg',
      bg_color: ICON_PALETTES[DEFAULT_APP_ICON].bg[1],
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

    removeRedundantAndroidLauncherPngs();
    writeAndroidVectorIcons(svgSource);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === SCRIPT_PATH) {
  syncTauriIcons({ force: true });
}
