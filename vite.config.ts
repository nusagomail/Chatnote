import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { SvelteKitPWA } from '@vite-pwa/sveltekit';
import { defineConfig } from 'vitest/config';
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
	define: {
		__APP_VERSION__: JSON.stringify(pkg.version)
	},
	plugins: [
		tailwindcss(),
		sveltekit(),
		SvelteKitPWA({
			registerType: 'autoUpdate',
			injectRegister: false,
			strategies: 'generateSW',
			manifest: {
				id: '/',
				name: 'Chatnote: Asisten Pencatat Pribadi',
				short_name: 'Chatnote',
				description: 'Catat keuangan, note, dan to-do cukup dengan mengetik seperti chat. Semua data tersimpan di perangkat.',
				lang: 'id',
				dir: 'ltr',
				start_url: '/',
				scope: '/',
				display: 'standalone',
				orientation: 'portrait',
				background_color: '#f8fafc',
				theme_color: '#059669',
				categories: ['finance', 'productivity'],
				icons: [
					{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
					{ src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
					{ src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
				]
			},
			workbox: {
				globPatterns: ['client/**/*.{js,css,ico,png,svg,webp,woff,woff2,json}'],
				navigateFallback: '/',
				cleanupOutdatedCaches: true
			},
			kit: {
				adapterFallback: 'index.html',
				spa: { fallbackMapping: '/' }
			},
			devOptions: {
				enabled: false
			}
		})
	],
	test: {
		include: ['src/**/*.test.ts'],
		environment: 'node'
	}
});
