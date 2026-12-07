'use strict';

// Builds dist/DiscordLink.mcpack from the minecraft-addon/ behavior pack.
// A .mcpack is just a ZIP of the behavior pack contents.

const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const addonDir = path.join(root, 'minecraft-addon');
const distDir = path.join(root, 'dist');
const outFile = path.join(distDir, 'DiscordLink.mcpack');

fs.mkdirSync(distDir, { recursive: true });

// Remove old output.
if (fs.existsSync(outFile)) fs.unlinkSync(outFile);

// Use the system `zip` command for reliable cross-version behavior.
// -r = recursive, -9 = max compression, -q = quiet.
const result = spawnSync('zip', ['-r', '-9', '-q', outFile, '.'], {
  cwd: addonDir,
  stdio: ['ignore', 'pipe', 'pipe'],
});

if (result.status !== 0) {
  console.error('zip failed:', result.stderr.toString());
  process.exit(1);
}

const stats = fs.statSync(outFile);
console.log(`Wrote ${outFile} (${stats.size} bytes)`);
