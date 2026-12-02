<script lang="ts">
	import Icon from './Icon.svelte';
	import TagList from './TagList.svelte';
	import { formatDateRelative, formatRupiahSigned } from '$lib/utils/format';
	import type { Category, Note, Transaction } from '$lib/db';

	let {
		tx = null,
		note = null,
		category = null,
		onedit,
		ondelete,
		ontoggle
	}: {
		tx?: Transaction | null;
		note?: Note | null;
		category?: Category | null;
		onedit: () => void;
		ondelete: () => void;
		ontoggle?: () => void;
	} = $props();

	const kindLabel = $derived(
		tx ? (tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran') : note?.kind === 'todo' ? 'To-do' : 'Note'
	);
	const badgeClass = $derived(
		tx
			? tx.type === 'income'
				? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200'
				: 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200'
			: note?.kind === 'todo'
				? 'bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200'
				: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200'
	);
</script>

<div class="w-full rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
	<div class="mb-2 flex items-center gap-2">
		<span class="rounded-full px-2 py-0.5 text-xs font-semibold {badgeClass}">{kindLabel}</span>
		{#if tx}
			<span class="text-xs text-slate-500 dark:text-slate-400">{category?.icon ?? '📦'} {category?.name ?? 'Lainnya'}</span>
		{/if}
		<span class="ml-auto text-xs text-slate-500 dark:text-slate-400">{formatDateRelative(tx?.date ?? note?.date ?? '')}</span>
	</div>

	{#if tx}
		<p class="text-xl font-bold tabular-nums {tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}">
			{formatRupiahSigned(tx.amount, tx.type)}
		</p>
		<p class="text-sm text-slate-700 dark:text-slate-300">{tx.description}</p>
		<div class="mt-1"><TagList tags={tx.tags} /></div>
	{:else if note}
		<div class="flex items-start gap-2">
			{#if note.kind === 'todo'}
				<button
					class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 {note.done
						? 'border-emerald-500 bg-emerald-500 text-white'
						: 'border-slate-400'}"
					aria-label={note.done ? 'Tandai belum selesai' : 'Tandai selesai'}
					onclick={ontoggle}
				>
					{#if note.done}<Icon name="check" size={14} stroke={3} />{/if}
				</button>
			{/if}
			<p class="whitespace-pre-wrap text-sm {note.done ? 'text-slate-400 line-through' : ''}">{note.text}</p>
		</div>
		<div class="mt-1"><TagList tags={note.tags} /></div>
	{/if}

	<div class="mt-2 flex justify-end gap-1 border-t border-slate-100 pt-2 dark:border-slate-800">
		<button class="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" onclick={onedit}>
			<Icon name="edit" size={14} /> Edit
		</button>
		<button class="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950" onclick={ondelete}>
			<Icon name="trash" size={14} /> Hapus
		</button>
	</div>
</div>
