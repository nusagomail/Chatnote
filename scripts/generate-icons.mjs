/**
 * Render static/icon.svg menjadi PNG (192, 512, apple-touch-icon 180).
 * Membutuhkan Playwright + Chromium (tidak dibutuhkan saat build/deploy,
 * karena PNG hasilnya ikut di-commit).
 *   npm run icons
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const svg = await readFile(join(root, 'static/icon.svg'), 'utf8');

let chromium;
try {
	({ chromium } = require('playwright'));
} catch {
	console.error('Playwright tidak ditemukan. Jalankan: npm i -D playwright && npx playwright install chromium');
	process.exit(1);
}

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [size, name] of [
	[192, 'icon-192.png'],
	[512, 'icon-512.png'],
	[180, 'apple-touch-icon.png']
]) {
	await page.setViewportSize({ width: size, height: size });
	await page.setContent(`<html><body style="margin:0">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
	await page.screenshot({ path: join(root, 'static', name), omitBackground: true });
	console.log('✓', name);
}
await browser.close();
