<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	let { open = $bindable(false), title, children }: { open?: boolean; title: string; children: Snippet } = $props();

	function onkey(e: KeyboardEvent) {
		if (e.key === 'Escape') open = false;
	}
</script>

<svelte:window onkeydown={open ? onkey : undefined} />

{#if open}
	<div class="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
		<button class="absolute inset-0 bg-black/40" aria-label="Tutup" onclick={() => (open = false)}></button>
		<div
			class="relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-xl sm:rounded-2xl dark:bg-slate-900"
		>
			<div class="mb-3 flex items-center justify-between">
				<h2 class="text-lg font-semibold">{title}</h2>
				<button class="rounded-full p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" onclick={() => (open = false)} aria-label="Tutup">
					<Icon name="x" />
				</button>
			</div>
			{@render children()}
		</div>
	</div>
{/if}
