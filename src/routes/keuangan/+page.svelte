<script lang="ts">
	import PageHeader from '$lib/components/PageHeader.svelte';
	import DonutChart from '$lib/components/DonutChart.svelte';
	import TrendChart from '$lib/components/TrendChart.svelte';
	import BudgetBar from '$lib/components/BudgetBar.svelte';
	import EditTransactionSheet from '$lib/components/EditTransactionSheet.svelte';
	import TagList from '$lib/components/TagList.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import { transactions, categories, categoryById, budgets } from '$lib/stores/data';
	import { budgetStatuses, byCategory, getRange, inRange, monthlyTrend, summarize, type PeriodKey } from '$lib/services/stats';
	import { deleteEntry, restoreEntry } from '$lib/services/entries';
	import { formatDateRelative, formatRupiah, formatRupiahSigned, formatMonth } from '$lib/utils/format';
	import { toISODate, addDays } from '$lib/parser';
	import { toast } from '$lib/stores/toast.svelte';
	import type { Transaction } from '$lib/db';

	const PERIODS: { value: PeriodKey; label: string }[] = [
		{ value: 'today', label: 'Hari' },
		{ value: 'week', label: 'Minggu' },
		{ value: 'month', label: 'Bulan' },
		{ value: 'custom', label: 'Custom' }
	];

	const now = new Date();
	let period = $state<PeriodKey>('month');
	let customFrom = $state(toISODate(addDays(now, -29)));
	let customTo = $state(toISODate(now));
	let typeFilter = $state<'all' | 'expense' | 'income'>('all');
	let categoryFilter = $state<string>('');

	let editTx = $state<Transaction | null>(null);
	let editOpen = $state(false);

	const range = $derived(getRange(period, now, { from: customFrom, to: customTo }));
	const allSummary = $derived(summarize($transactions));
	const periodTxs = $derived($transactions.filter((t) => inRange(t, range)));
	const periodSummary = $derived(summarize(periodTxs));
	const perCategory = $derived(byCategory(periodTxs, $categories));
	const trend = $derived(monthlyTrend($transactions, now, 6));
	const monthTxs = $derived($transactions.filter((t) => inRange(t, getRange('month', now))));
	const budgetList = $derived(budgetStatuses($budgets, $categories, monthTxs));

	const listed = $derived(
		periodTxs.filter((t) => (typeFilter === 'all' || t.type === typeFilter) && (!categoryFilter || t.categoryId === categoryFilter))
	);
	const grouped = $derived.by(() => {
		const groups: { date: string; items: Transaction[]; net: number }[] = [];
		for (const t of listed) {
			let g = groups[groups.length - 1];
			if (!g || g.date !== t.date) groups.push((g = { date: t.date, items: [], net: 0 }));
			g.items.push(t);
			g.net += t.type === 'income' ? t.amount : -t.amount;
		}
		return groups;
	});

	const rangeText = $derived(
		period === 'month' ? formatMonth(range.from) : range.from === range.to ? formatDateRelative(range.from, now) : `${formatDateRelative(range.from, now)} – ${formatDateRelative(range.to, now)}`
	);

	async function remove(t: Transaction) {
		await deleteEntry({ table: 'transactions', id: t.id });
		toast.show('Transaksi dihapus.', { label: 'Urungkan', run: () => void restoreEntry({ table: 'transactions', id: t.id }) });
	}
</script>

<PageHeader title="Keuangan" subtitle={rangeText} />

<div class="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
	<!-- Saldo -->
	<section class="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 p-4 text-white shadow">
		<p class="text-sm text-emerald-100">Saldo (semua waktu)</p>
		<p class="text-3xl font-bold tabular-nums">{formatRupiah(allSummary.balance)}</p>
		<div class="mt-3 grid grid-cols-2 gap-3 text-sm">
			<div class="rounded-xl bg-white/10 p-2.5">
				<p class="text-emerald-100">Masuk · {PERIODS.find((p) => p.value === period)?.label}</p>
				<p class="font-semibold tabular-nums">{formatRupiah(periodSummary.income)}</p>
			</div>
			<div class="rounded-xl bg-white/10 p-2.5">
				<p class="text-emerald-100">Keluar · {PERIODS.find((p) => p.value === period)?.label}</p>
				<p class="font-semibold tabular-nums">{formatRupiah(periodSummary.expense)}</p>
			</div>
		</div>
	</section>

	<!-- Periode -->
	<div class="flex gap-2 overflow-x-auto" role="tablist" aria-label="Periode">
		{#each PERIODS as p (p.value)}
			<button role="tab" aria-selected={period === p.value} class="chip {period === p.value ? 'chip-on' : 'chip-off'}" onclick={() => (period = p.value)}>{p.label}</button>
		{/each}
	</div>
	{#if period === 'custom'}
		<div class="grid grid-cols-2 gap-2">
			<label class="block"><span class="field-label">Dari</span><input class="field" type="date" bind:value={customFrom} /></label>
			<label class="block"><span class="field-label">Sampai</span><input class="field" type="date" bind:value={customTo} /></label>
		</div>
	{/if}

	<!-- Donat -->
	<section class="card">
		<h2 class="mb-3 font-semibold">Pengeluaran per kategori</h2>
		{#if perCategory.length}
			<DonutChart data={perCategory} />
		{:else}
			<p class="py-6 text-center text-sm text-slate-500 dark:text-slate-400">Belum ada pengeluaran di periode ini.</p>
		{/if}
	</section>

	<!-- Tren -->
	<section class="card">
		<h2 class="mb-3 font-semibold">Tren 6 bulan</h2>
		<TrendChart data={trend} />
	</section>

	<!-- Budget -->
	<section class="card">
		<div class="mb-3 flex items-center justify-between">
			<h2 class="font-semibold">Budget bulan ini</h2>
			<a href="/pengaturan#budget" class="text-sm font-medium text-emerald-600 dark:text-emerald-400">Atur</a>
		</div>
		{#if budgetList.length}
			<div class="space-y-3">
				{#each budgetList as s (s.budget.id)}
					<BudgetBar status={s} />
				{/each}
			</div>
		{:else}
			<p class="text-sm text-slate-500 dark:text-slate-400">Belum ada budget. Atur batas bulanan per kategori di Pengaturan.</p>
		{/if}
	</section>

	<!-- Daftar transaksi -->
	<section>
		<div class="mb-2 flex items-center gap-2">
			<h2 class="flex-1 font-semibold">Transaksi ({listed.length})</h2>
			<select class="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900" bind:value={typeFilter} aria-label="Filter jenis">
				<option value="all">Semua</option>
				<option value="expense">Keluar</option>
				<option value="income">Masuk</option>
			</select>
			<select class="max-w-32 rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900" bind:value={categoryFilter} aria-label="Filter kategori">
				<option value="">Semua kategori</option>
				{#each $categories as c (c.id)}<option value={c.id}>{c.name}</option>{/each}
			</select>
		</div>
		{#if grouped.length === 0}
			<p class="card text-center text-sm text-slate-500 dark:text-slate-400">Tidak ada transaksi. Catat lewat tab Chat, misalnya "makan 25rb".</p>
		{/if}
		<div class="space-y-3">
			{#each grouped as g (g.date)}
				<div class="card !p-0">
					<div class="flex justify-between border-b border-slate-100 px-4 py-2 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
						<span>{formatDateRelative(g.date, now)}</span>
						<span class="tabular-nums">{formatRupiahSigned(Math.abs(g.net), g.net >= 0 ? 'income' : 'expense')}</span>
					</div>
					<ul class="divide-y divide-slate-100 dark:divide-slate-800">
						{#each g.items as t (t.id)}
							{@const cat = t.categoryId ? $categoryById.get(t.categoryId) : undefined}
							<li class="flex items-center gap-3 px-4 py-2.5">
								<button class="flex min-w-0 flex-1 items-center gap-3 text-left" onclick={() => { editTx = t; editOpen = true; }}>
									<span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg" style="background:{(cat?.color ?? '#64748b')}22">{cat?.icon ?? '📦'}</span>
									<span class="min-w-0 flex-1">
										<span class="block truncate text-sm font-medium">{t.description}</span>
										<span class="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">{cat?.name ?? 'Lainnya'}{#if t.tags.length}<span class="ml-1"><TagList tags={t.tags} /></span>{/if}</span>
									</span>
									<span class="text-sm font-semibold tabular-nums {t.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}">{formatRupiahSigned(t.amount, t.type)}</span>
								</button>
								<button class="rounded-full p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950" onclick={() => remove(t)} aria-label="Hapus transaksi {t.description}">
									<Icon name="trash" size={16} />
								</button>
							</li>
						{/each}
					</ul>
				</div>
			{/each}
		</div>
	</section>
</div>

<EditTransactionSheet bind:open={editOpen} tx={editTx} />
