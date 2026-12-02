<script lang="ts" module>
	import type { InputMode } from '$lib/parser';
	export const MODES: { value: InputMode; label: string; short: string; hint: string }[] = [
		{ value: 'auto', label: 'Otomatis', short: 'Auto', hint: 'Deteksi otomatis' },
		{ value: 'money', label: 'Uang', short: 'Uang', hint: 'Selalu transaksi' },
		{ value: 'note', label: 'Note', short: 'Note', hint: 'Selalu catatan' },
		{ value: 'todo', label: 'Todo', short: 'Todo', hint: 'Selalu to-do' }
	];
</script>

<script lang="ts">
	let { mode = $bindable('auto') }: { mode?: InputMode } = $props();
	let open = $state(false);
	const current = $derived(MODES.find((m) => m.value === mode) ?? MODES[0]);
</script>

<div class="relative">
	<button
		type="button"
		class="h-11 rounded-full border px-3 text-xs font-semibold transition-colors {mode === 'auto'
			? 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
			: 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'}"
		aria-haspopup="menu"
		aria-expanded={open}
		aria-label="Mode input: {current.label}"
		onclick={() => (open = !open)}
	>
		{current.short}
	</button>
	{#if open}
		<button class="fixed inset-0 z-30 cursor-default" aria-label="Tutup menu" onclick={() => (open = false)}></button>
		<div class="absolute bottom-12 left-0 z-40 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900" role="menu">
			{#each MODES as m (m.value)}
				<button
					role="menuitemradio"
					aria-checked={m.value === mode}
					class="flex w-full flex-col items-start px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800 {m.value === mode ? 'bg-emerald-50 dark:bg-emerald-950' : ''}"
					onclick={() => {
						mode = m.value;
						open = false;
					}}
				>
					<span class="text-sm font-medium">{m.label}</span>
					<span class="text-xs text-slate-500 dark:text-slate-400">{m.hint}</span>
				</button>
			{/each}
		</div>
	{/if}
</div>
