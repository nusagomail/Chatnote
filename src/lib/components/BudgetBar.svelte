<script lang="ts">
	import { formatRupiah } from '$lib/utils/format';
	import type { BudgetStatus } from '$lib/services/stats';

	let { status }: { status: BudgetStatus } = $props();
	const pct = $derived(Math.round(status.ratio * 100));
	const barColor = $derived(status.level === 'over' ? 'bg-rose-500' : status.level === 'warning' ? 'bg-amber-500' : 'bg-emerald-500');
</script>

<div>
	<div class="mb-1 flex items-baseline justify-between gap-2 text-sm">
		<span class="font-medium">{status.category.icon} {status.category.name}</span>
		<span class="text-xs tabular-nums text-slate-500 dark:text-slate-400">{formatRupiah(status.spent)} / {formatRupiah(status.budget.amount)}</span>
	</div>
	<div class="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Budget {status.category.name}">
		<div class="h-full rounded-full {barColor} transition-all" style="width:{Math.min(pct, 100)}%"></div>
	</div>
	<p class="mt-0.5 text-xs {status.level === 'over' ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}">
		{#if status.remaining >= 0}
			{pct}% terpakai · sisa {formatRupiah(status.remaining)}
		{:else}
			Terlampaui {formatRupiah(-status.remaining)} ({pct}%)
		{/if}
	</p>
</div>
