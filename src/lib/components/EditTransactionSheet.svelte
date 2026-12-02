<script lang="ts">
	import Sheet from './Sheet.svelte';
	import { categories } from '$lib/stores/data';
	import { updateTransaction } from '$lib/services/entries';
	import { formatNumber, parseRupiahInput } from '$lib/utils/format';
	import { toast } from '$lib/stores/toast.svelte';
	import type { Transaction } from '$lib/db';

	let { open = $bindable(false), tx }: { open?: boolean; tx: Transaction | null } = $props();

	let amount = $state('');
	let type = $state<'income' | 'expense'>('expense');
	let categoryId = $state('');
	let date = $state('');
	let description = $state('');
	let tags = $state('');
	let error = $state('');

	$effect(() => {
		if (open && tx) {
			amount = formatNumber(tx.amount);
			type = tx.type;
			categoryId = tx.categoryId ?? '';
			date = tx.date;
			description = tx.description;
			tags = tx.tags.map((t) => `#${t}`).join(' ');
			error = '';
		}
	});

	const options = $derived($categories.filter((c) => c.type === 'both' || c.type === type || c.id === categoryId));

	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (!tx) return;
		const value = parseRupiahInput(amount);
		if (!value || value <= 0) {
			error = 'Nominal tidak valid. Contoh: 25000 atau 25rb.';
			return;
		}
		if (!date) {
			error = 'Tanggal wajib diisi.';
			return;
		}
		const tagList = [...new Set(tags.split(/[\s,]+/).map((t) => t.replace(/^#/, '').toLowerCase()).filter(Boolean))];
		const res = await updateTransaction(tx.id, {
			amount: value,
			type,
			categoryId: categoryId || null,
			date,
			description: description.trim() || tx.description,
			tags: tagList
		});
		open = false;
		if (res.learnedKeyword) {
			const cat = $categories.find((c) => c.id === categoryId);
			toast.show(`Siap! "${res.learnedKeyword}" sekarang otomatis masuk ${cat?.name ?? 'kategori ini'}.`);
		} else toast.show('Transaksi diperbarui.');
	}
</script>

<Sheet bind:open title="Edit transaksi">
	<form class="space-y-3" onsubmit={save}>
		<div class="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
			{#each [['expense', 'Pengeluaran'], ['income', 'Pemasukan']] as [v, label] (v)}
				<button
					type="button"
					class="rounded-lg py-2 text-sm font-medium {type === v
						? v === 'income'
							? 'bg-white text-emerald-700 shadow dark:bg-slate-900 dark:text-emerald-400'
							: 'bg-white text-rose-700 shadow dark:bg-slate-900 dark:text-rose-400'
						: 'text-slate-500'}"
					onclick={() => (type = v as 'income' | 'expense')}>{label}</button
				>
			{/each}
		</div>
		<label class="block">
			<span class="field-label">Nominal (Rp)</span>
			<input class="field" inputmode="decimal" bind:value={amount} required />
		</label>
		<label class="block">
			<span class="field-label">Kategori</span>
			<select class="field" bind:value={categoryId}>
				{#each options as c (c.id)}
					<option value={c.id}>{c.icon} {c.name}</option>
				{/each}
			</select>
			<span class="mt-1 block text-xs text-slate-500 dark:text-slate-400">Mengganti kategori membuat app belajar kata kunci baru.</span>
		</label>
		<label class="block">
			<span class="field-label">Tanggal</span>
			<input class="field" type="date" bind:value={date} required />
		</label>
		<label class="block">
			<span class="field-label">Deskripsi</span>
			<input class="field" bind:value={description} />
		</label>
		<label class="block">
			<span class="field-label">Tag</span>
			<input class="field" bind:value={tags} placeholder="#kantor #liburan" />
		</label>
		{#if error}<p class="text-sm text-rose-600">{error}</p>{/if}
		<button class="btn-primary w-full" type="submit">Simpan</button>
	</form>
</Sheet>
