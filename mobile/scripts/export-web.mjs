// Builds the web version of the app into ../site/app so the website serves it at acfmfuta.org/app/.
// iPhone users open that page in Safari and tap Share → Add to Home Screen.
// Run from the mobile folder:  node scripts/export-web.mjs
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.resolve(ROOT, '..', 'site', 'app');
const BASE = '/app';
const appJsonPath = path.join(ROOT, 'app.json');
const original = fs.readFileSync(appJsonPath, 'utf8');

// Expo reads the base path from app.json: set it only for this export, then put the file back.
const cfg = JSON.parse(original);
cfg.expo.experiments = { ...cfg.expo.experiments, baseUrl: BASE };
fs.writeFileSync(appJsonPath, JSON.stringify(cfg, null, 2) + '\n');
try {
  fs.rmSync(OUT, { recursive: true, force: true });
  execSync(`npx expo export -p web --clear --output-dir "${OUT}"`, { cwd: ROOT, stdio: 'inherit' });
} finally {
  fs.writeFileSync(appJsonPath, original);
}

// Home-screen icon and manifest, so the saved app opens full screen with the church icon.
fs.copyFileSync(path.join(ROOT, 'assets/images/icon.png'), path.join(OUT, 'icon-512.png'));
fs.writeFileSync(path.join(OUT, 'manifest.webmanifest'), JSON.stringify({
  name: 'ACFM FUTA', short_name: 'ACFM FUTA', description: 'Programmes, the Bible plan, sermons, announcements and giving for ACFM FUTA.',
  start_url: `${BASE}/`, scope: `${BASE}/`, display: 'standalone', background_color: '#04060d', theme_color: '#04060d',
  icons: [{ src: `${BASE}/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' }],
}, null, 2));

const indexPath = path.join(OUT, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
const head = [
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">',
  '<meta name="apple-mobile-web-app-title" content="ACFM FUTA">',
  '<meta name="theme-color" content="#04060d">',
  `<link rel="apple-touch-icon" href="${BASE}/icon-512.png">`,
  `<link rel="manifest" href="${BASE}/manifest.webmanifest">`,
  '<style>html,body{background:#04060d}</style>',
].join('\n');
html = html
  .replace(/<title>[^<]*<\/title>/, '<title>ACFM FUTA</title>')
  .replace(/<meta name="viewport" content="([^"]*)"/, (m, c) => (c.includes('viewport-fit') ? m : `<meta name="viewport" content="${c}, viewport-fit=cover"`))
  .replace('</head>', `${head}\n</head>`);
fs.writeFileSync(indexPath, html);

// The website is plain static hosting: give every screen its own copy of the page so links and refreshes work.
for (const route of ['calendar', 'bible', 'sermons', 'give', 'read', 'reminders', 'announcements']) {
  fs.mkdirSync(path.join(OUT, route), { recursive: true });
  fs.writeFileSync(path.join(OUT, route, 'index.html'), html);
}
console.log(`Web app written to ${OUT}`);
