<script lang="ts">
	import { untrack } from 'svelte';
	import Icon from './Icon.svelte';
	import { addKeyword, deleteCategory, removeKeyword, updateCategory, CategoryError } from '$lib/services/categories';
	import { toast } from '$lib/stores/toast.svelte';
	import type { Category } from '$lib/db';
	import type { CategoryType } from '$lib/parser';

	let { category }: { category: Category } = $props();

	let open = $state(false);
	let name = $state('');
	let icon = $state('');
	let color = $state('#64748b');
	let type = $state<CategoryType>('expense');
	let newKeyword = $state('');

	// Isi form hanya saat panel dibuka (bukan setiap kali data kategori berubah).
	$effect(() => {
		if (open)
			untrack(() => {
				name = category.name;
				icon = category.icon;
				color = category.color;
				type = category.type;
			});
	});

	async function save() {
		try {
			await updateCategory(category.id, { name, icon, color, type });
			toast.show('Kategori disimpan.');
		} catch (e) {
			toast.show(e instanceof CategoryError ? e.message : 'Gagal menyimpan kategori.');
		}
	}

	async function addKw(e: SubmitEvent) {
		e.preventDefault();
		const parts = newKeyword.split(',').map((s) => s.trim()).filter(Boolean);
		for (const p of parts) await addKeyword(category.id, p);
		newKeyword = '';
	}

	async function remove() {
		if (!confirm(`Hapus kategori "${category.name}"? Transaksinya dipindah ke Lainnya.`)) return;
		try {
			const n = await deleteCategory(category.id);
			toast.show(n ? `Kategori dihapus, ${n} transaksi dipindah ke Lainnya.` : 'Kategori dihapus.');
		} catch (e) {
			toast.show(e instanceof CategoryError ? e.message : 'Gagal menghapus.');
		}
	}

	const TYPE_LABEL: Record<CategoryType, string> = { expense: 'Pengeluaran', income: 'Pemasukan', both: 'Keduanya' };
</script>

<li class="border-b border-slate-100 last:border-0 dark:border-slate-800">
	<button class="flex w-full items-center gap-3 px-4 py-3 text-left" onclick={() => (open = !open)} aria-expanded={open}>
		<span class="flex h-9 w-9 items-center justify-center rounded-full text-lg" style="background:{category.color}22">{category.icon}</span>
		<span class="min-w-0 flex-1">
			<span class="block font-medium">{category.name}</span>
			<span class="block truncate text-xs text-slate-500 dark:text-slate-400">
				{TYPE_LABEL[category.type]} · {category.isFallback ? 'cadangan bila tidak ada yang cocok' : `${category.keywords.length} kata kunci`}
			</span>
		</span>
		<Icon name="chevron" size={18} class="text-slate-400 transition-transform {open ? 'rotate-90' : ''}" />
	</button>

	{#if open}
		<div class="space-y-3 px-4 pb-4">
			<div class="grid grid-cols-[4rem_1fr_3rem] gap-2">
				<label class="block"><span class="field-label">Ikon</span><input class="field text-center" bind:value={icon} maxlength="4" /></label>
				<label class="block"><span class="field-label">Nama</span><input class="field" bind:value={name} /></label>
				<label class="block"><span class="field-label">Warna</span><input class="field !h-[46px] !p-1" type="color" bind:value={color} /></label>
			</div>
			{#if !category.isFallback}
				<label class="block">
					<span class="field-label">Jenis</span>
					<select class="field" bind:value={type}>
						<option value="expense">Pengeluaran</option>
						<option value="income">Pemasukan</option>
						<option value="both">Keduanya</option>
					</select>
				</label>
			{/if}
			<button class="btn-secondary w-full" onclick={save}>Simpan perubahan</button>

			{#if !category.isFallback}
				<div>
					<p class="field-label mb-1">Kata kunci</p>
					<div class="flex flex-wrap gap-1.5">
						{#each category.keywords as kw (kw)}
							<span class="flex items-center gap-1 rounded-full bg-slate-100 py-1 pl-2.5 pr-1 text-xs dark:bg-slate-800">
								{kw}
								<button class="rounded-full p-0.5 hover:bg-slate-300 dark:hover:bg-slate-700" onclick={() => removeKeyword(category.id, kw)} aria-label="Hapus kata kunci {kw}">
									<Icon name="x" size={12} />
								</button>
							</span>
						{:else}
							<span class="text-xs text-slate-500">Belum ada kata kunci.</span>
						{/each}
					</div>
					<form class="mt-2 flex gap-2" onsubmit={addKw}>
						<input class="field !mt-0 flex-1" placeholder="Tambah kata kunci (pisahkan koma)" bind:value={newKeyword} />
						<button class="btn-primary !px-3" aria-label="Tambah kata kunci" disabled={!newKeyword.trim()}><Icon name="plus" /></button>
					</form>
				</div>
				<button class="flex items-center gap-1 text-sm font-medium text-rose-600 dark:text-rose-400" onclick={remove}>
					<Icon name="trash" size={16} /> Hapus kategori
				</button>
			{/if}
		</div>
	{/if}
</li>
