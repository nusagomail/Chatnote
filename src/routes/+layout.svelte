<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { pwaInfo } from 'virtual:pwa-info';
	import { ensureSeeded } from '$lib/db';
	import { theme } from '$lib/stores/theme.svelte';
	import BottomNav from '$lib/components/BottomNav.svelte';
	import BackupBanner from '$lib/components/BackupBanner.svelte';
	import Toasts from '$lib/components/Toasts.svelte';

	let { children } = $props();
	let ready = $state(false);
	let error = $state<string | null>(null);

	const webManifestLink = pwaInfo ? pwaInfo.webManifest.linkTag : '';

	onMount(async () => {
		theme.init();
		try {
			await ensureSeeded();
			ready = true;
		} catch (e) {
			console.error(e);
			error = 'Penyimpanan perangkat tidak tersedia. Pastikan tidak memakai mode penyamaran (incognito).';
		}
		if (pwaInfo) {
			const { registerSW } = await import('virtual:pwa-register');
			registerSW({ immediate: true });
		}
	});
</script>

<svelte:head>
	<title>Chatnote</title>
	{@html webManifestLink}
</svelte:head>

<div class="mx-auto flex h-dvh max-w-lg flex-col bg-slate-50 dark:bg-slate-950">
	<BackupBanner />
	<main class="relative flex min-h-0 flex-1 flex-col">
		{#if error}
			<p class="m-4 rounded-lg bg-red-100 p-4 text-red-800 dark:bg-red-900/40 dark:text-red-100">{error}</p>
		{:else if ready}
			{@render children()}
		{/if}
	</main>
	<BottomNav />
</div>
<Toasts />
