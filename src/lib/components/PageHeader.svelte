<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	let { title, subtitle, back, actions }: { title: string; subtitle?: string; back?: string; actions?: Snippet } = $props();
</script>

<header
	class="sticky top-0 z-20 flex items-center gap-2 border-b border-slate-200 bg-white/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur dark:border-slate-800 dark:bg-slate-950/90"
>
	<div class="flex h-14 flex-1 items-center gap-2">
		{#if back}
			<a href={back} class="-ml-2 rounded-full p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" aria-label="Kembali">
				<Icon name="back" />
			</a>
		{/if}
		<div class="min-w-0 flex-1">
			<h1 class="truncate text-lg font-semibold leading-tight">{title}</h1>
			{#if subtitle}<p class="truncate text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>{/if}
		</div>
		{#if actions}{@render actions()}{/if}
		{#if !back}
			<a href="/pengaturan" class="rounded-full p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" aria-label="Pengaturan">
				<Icon name="settings" />
			</a>
		{/if}
	</div>
</header>
