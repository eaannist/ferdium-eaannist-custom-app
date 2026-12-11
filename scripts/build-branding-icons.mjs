#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const logoPath = join(root, 'branding', 'logo.png');
const sizes = [16, 24, 32, 48, 64, 96, 128, 256, 512, 1024];
const icoSizes = [16, 24, 32, 48, 64, 128, 256];

function ensureDir(filePath) {
  mkdirSync(dirname(filePath), { recursive: true });
}

function pngPath(size) {
  return join(root, 'build-helpers', 'images', 'icons', `${size}x${size}.png`);
}

function resizeIcons() {
  const destinations = sizes.map(
    size => `'${pngPath(size).replaceAll("'", "''")}'`,
  );
  const sizeList = sizes.join(',');
  const script = `
$ProgressPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Image]::FromFile('${logoPath.replaceAll("'", "''")}')
$sizes = @(${sizeList})
$destinations = @(${destinations.join(',')})
for ($i = 0; $i -lt $sizes.Length; $i++) {
  $size = [int]$sizes[$i]
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $graphics = [System.Drawing.Graphics]::FromImage($bmp)
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $graphics.Clear([System.Drawing.Color]::Transparent)
  $graphics.DrawImage($src, 0, 0, $size, $size)
  $target = $destinations[$i]
  $directory = Split-Path -Parent $target
  if (-not (Test-Path $directory)) { New-Item -ItemType Directory -Path $directory | Out-Null }
  $bmp.Save($target, [System.Drawing.Imaging.ImageFormat]::Png)
  $graphics.Dispose()
  $bmp.Dispose()
}
$src.Dispose()
`;
  const encoded = Buffer.from(script, 'utf16le').toString('base64');
  execFileSync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded],
    { stdio: 'inherit' },
  );
}

function writeIco(destination, images) {
  const headerSize = 6 + images.length * 16;
  let offset = headerSize;
  const entries = images.map(image => {
    const entry = { ...image, offset };
    offset += image.png.length;
    return entry;
  });
  const buffer = Buffer.alloc(offset);
  buffer.writeUInt16LE(0, 0);
  buffer.writeUInt16LE(1, 2);
  buffer.writeUInt16LE(images.length, 4);
  entries.forEach((entry, index) => {
    const cursor = 6 + index * 16;
    buffer.writeUInt8(entry.size === 256 ? 0 : entry.size, cursor);
    buffer.writeUInt8(entry.size === 256 ? 0 : entry.size, cursor + 1);
    buffer.writeUInt8(0, cursor + 2);
    buffer.writeUInt8(0, cursor + 3);
    buffer.writeUInt16LE(1, cursor + 4);
    buffer.writeUInt16LE(32, cursor + 6);
    buffer.writeUInt32LE(entry.png.length, cursor + 8);
    buffer.writeUInt32LE(entry.offset, cursor + 12);
    entry.png.copy(buffer, entry.offset);
  });
  ensureDir(destination);
  writeFileSync(destination, buffer);
}

function writeLogoSvg(destination, png) {
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <image href="data:image/png;base64,${png.toString('base64')}" width="512" height="512"/>
</svg>
`;
  ensureDir(destination);
  writeFileSync(destination, svg);
}

resizeIcons();

const iconPng = readFileSync(pngPath(1024));
ensureDir(join(root, 'build-helpers', 'images', 'icon.png'));
writeFileSync(join(root, 'build-helpers', 'images', 'icon.png'), iconPng);
writeFileSync(
  join(root, 'src', 'assets', 'images', 'icons', '256x256.png'),
  readFileSync(pngPath(256)),
);
writeFileSync(
  join(root, 'src', 'assets', 'images', 'logo.png'),
  readFileSync(logoPath),
);
writeFileSync(
  join(root, 'src', 'internal-server', 'public', 'images', 'logo.png'),
  readFileSync(logoPath),
);
writeFileSync(
  join(root, 'build-helpers', 'images', 'download.png'),
  readFileSync(join(root, 'branding', 'download.png')),
);
writeFileSync(
  join(root, 'build-helpers', 'images', 'gradient.png'),
  readFileSync(join(root, 'branding', 'gradient.png')),
);

const icoImages = icoSizes.map(size => ({
  size,
  png: readFileSync(pngPath(size)),
}));
const icoTargets = [
  join(root, 'build-helpers', 'images', 'icon.ico'),
  join(root, 'src', 'assets', 'images', 'tray', 'win32', 'tray.ico'),
  join(root, 'src', 'assets', 'images', 'taskbar', 'win32', 'display.ico'),
];
for (const target of icoTargets) {
  writeIco(target, icoImages);
}

const logoBytes = readFileSync(logoPath);
writeLogoSvg(join(root, 'src', 'assets', 'images', 'logo.svg'), logoBytes);
writeLogoSvg(
  join(root, 'src', 'assets', 'images', 'logo-beard-only.svg'),
  logoBytes,
);
writeLogoSvg(join(root, 'branding', 'ferdium-resources.svg'), logoBytes);
