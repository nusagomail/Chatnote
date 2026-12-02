<script lang="ts">
	import { onMount } from 'svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import CategoryEditor from '$lib/components/CategoryEditor.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import { categories, budgets } from '$lib/stores/data';
	import { theme, type ThemePref } from '$lib/stores/theme.svelte';
	import { toast } from '$lib/stores/toast.svelte';
	import { budgetsRepo, categoriesRepo, transactionsRepo, exportBackup, markBackedUp, restoreBackup, settingsRepo, SETTING_KEYS, BackupError } from '$lib/db';
	import { createCategory, CategoryError } from '$lib/services/categories';
	import { transactionsToCSV } from '$lib/services/csv';
	import { clearChat } from '$lib/services/chat';
	import { downloadFile } from '$lib/utils/download';
	import { formatNumber, parseRupiahInput } from '$lib/utils/format';
	import { toISODate } from '$lib/parser';

	let lastBackupAt = $state<number | null>(null);
	let restoring = $state(false);
	let fileInput: HTMLInputElement | undefined = $state();

	let newName = $state('');
	let newIcon = $state('🏷️');
	let newType = $state<'expense' | 'income' | 'both'>('expense');
	let showNew = $state(false);

	const expenseCats = $derived($categories.filter((c) => c.type !== 'income'));
	const budgetMap = $derived(new Map($budgets.map((b) => [b.categoryId, b.amount])));
	const totalBudget = $derived($budgets.reduce((s, b) => s + b.amount, 0));

	const THEMES: { value: ThemePref; label: string }[] = [
		{ value: 'light', label: 'Terang' },
		{ value: 'dark', label: 'Gelap' },
		{ value: 'system', label: 'Ikuti sistem' }
	];

	onMount(async () => {
		lastBackupAt = await settingsRepo.getValue<number | null>(SETTING_KEYS.lastBackupAt, null);
	});

	async function saveBudget(categoryId: string, value: string) {
		const v = value.trim() === '' ? 0 : parseRupiahInput(value);
		if (v === null) {
			toast.show('Nominal budget tidak valid.');
			return;
		}
		await budgetsRepo.setBudget(categoryId, v);
		toast.show(v > 0 ? 'Budget disimpan.' : 'Budget dihapus.');
	}

	async function backup() {
		const data = await exportBackup();
		downloadFile(`chatnote-backup-${toISODate(new Date())}.json`, JSON.stringify(data, null, 2), 'application/json');
		await markBackedUp();
		lastBackupAt = Date.now();
		toast.show('Backup diunduh. Simpan file-nya di tempat aman.');
	}

	async function restore(e: Event) {
		const file = (e.target as HTMLInputElement).files?.[0];
		if (!file) return;
		restoring = true;
		try {
			const text = await file.text();
			if (!confirm('Gabungkan data dari backup ini? Data yang lebih baru tetap dipertahankan.')) return;
			const r = await restoreBackup(text, 'merge');
			toast.show(`Restore selesai: ${r.applied} dari ${r.total} data diperbarui.`);
		} catch (err) {
			toast.show(err instanceof BackupError ? err.message : 'Gagal membaca file backup.');
		} finally {
			restoring = false;
			if (fileInput) fileInput.value = '';
		}
	}

	async function exportCsv() {
		const [txs, cats] = await Promise.all([transactionsRepo.listAll(), categoriesRepo.list()]);
		if (txs.length === 0) {
			toast.show('Belum ada transaksi untuk diekspor.');
			return;
		}
		downloadFile(`chatnote-transaksi-${toISODate(new Date())}.csv`, transactionsToCSV(txs, cats), 'text/csv;charset=utf-8');
	}

	async function addCategory(e: SubmitEvent) {
		e.preventDefault();
		try {
			await createCategory({ name: newName, icon: newIcon, type: newType, color: '#0ea5e9' });
			toast.show(`Kategori "${newName.trim()}" dibuat. Tambahkan kata kuncinya.`);
			newName = '';
			newIcon = '🏷️';
			showNew = false;
		} catch (err) {
			toast.show(err instanceof CategoryError ? err.message : 'Gagal membuat kategori.');
		}
	}

	async function resetChat() {
		if (confirm('Hapus semua riwayat chat? Transaksi & note tidak ikut terhapus.')) {
			await clearChat();
			toast.show('Riwayat chat dihapus.');
		}
	}

	const lastBackupText = $derived(
		lastBackupAt
			? `Terakhir: ${new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(lastBackupAt))}`
			: 'Belum pernah backup'
	);
</script>

<PageHeader title="Pengaturan" back="/" />

<div class="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
	<section>
		<h2 class="mb-2 px-1 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Tampilan</h2>
		<div class="card grid grid-cols-3 gap-2 !p-2" role="radiogroup" aria-label="Tema">
			{#each THEMES as t (t.value)}
				<button role="radio" aria-checked={theme.pref === t.value} class="rounded-xl py-2 text-sm font-medium {theme.pref === t.value ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300'}" onclick={() => theme.set(t.value)}>{t.label}</button>
			{/each}
		</div>
	</section>

	<section>
		<div class="mb-2 flex items-center justify-between px-1">
			<h2 class="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Kategori & kata kunci</h2>
			<button class="flex items-center gap-1 text-sm font-medium text-emerald-600 dark:text-emerald-400" onclick={() => (showNew = !showNew)}><Icon name="plus" size={16} /> Baru</button>
		</div>
		{#if showNew}
			<form class="card mb-2 space-y-2" onsubmit={addCategory}>
				<div class="grid grid-cols-[4rem_1fr] gap-2">
					<label class="block"><span class="field-label">Ikon</span><input class="field text-center" bind:value={newIcon} maxlength="4" /></label>
					<label class="block"><span class="field-label">Nama</span><input class="field" bind:value={newName} placeholder="mis. Hewan peliharaan" required /></label>
				</div>
				<label class="block">
					<span class="field-label">Jenis</span>
					<select class="field" bind:value={newType}>
						<option value="expense">Pengeluaran</option>
						<option value="income">Pemasukan</option>
						<option value="both">Keduanya</option>
					</select>
				</label>
				<button class="btn-primary w-full">Buat kategori</button>
			</form>
		{/if}
		<p class="mb-2 px-1 text-xs text-slate-500 dark:text-slate-400">
			Kata kunci dipakai untuk menebak kategori. Saat kamu mengoreksi kategori sebuah transaksi, kata kunci baru tersimpan otomatis.
		</p>
		<ul class="card !p-0">
			{#each $categories as c (c.id)}
				<CategoryEditor category={c} />
			{/each}
		</ul>
	</section>

	<section id="budget">
		<h2 class="mb-2 px-1 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Budget bulanan</h2>
		<div class="card space-y-2">
			{#each expenseCats as c (c.id)}
				<label class="flex items-center gap-3">
					<span class="w-8 text-center text-lg">{c.icon}</span>
					<span class="flex-1 text-sm">{c.name}</span>
					<input
						class="w-36 rounded-xl border border-slate-300 bg-white px-3 py-2 text-right text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
						inputmode="decimal"
						placeholder="—"
						value={budgetMap.has(c.id) ? formatNumber(budgetMap.get(c.id)!) : ''}
						onchange={(e) => saveBudget(c.id, e.currentTarget.value)}
						aria-label="Budget {c.name}"
					/>
				</label>
			{/each}
			<p class="border-t border-slate-100 pt-2 text-right text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
				Total budget: Rp {formatNumber(totalBudget)} · kosongkan untuk menghapus
			</p>
		</div>
	</section>

	<section id="backup">
		<h2 class="mb-2 px-1 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Data</h2>
		<div class="card space-y-3">
			<p class="text-sm text-slate-600 dark:text-slate-300">
				Semua data hanya tersimpan di perangkat ini. Backup rutin supaya tidak hilang saat ganti HP atau data browser terhapus.
			</p>
			<p class="text-xs text-slate-500 dark:text-slate-400">{lastBackupText}</p>
			<div class="grid grid-cols-2 gap-2">
				<button class="btn-primary flex items-center justify-center gap-2" onclick={backup}><Icon name="download" size={18} /> Backup JSON</button>
				<button class="btn-secondary flex items-center justify-center gap-2" onclick={() => fileInput?.click()} disabled={restoring}><Icon name="upload" size={18} /> Restore</button>
			</div>
			<input bind:this={fileInput} type="file" accept="application/json,.json" class="hidden" onchange={restore} />
			<button class="btn-secondary flex w-full items-center justify-center gap-2" onclick={exportCsv}><Icon name="download" size={18} /> Ekspor transaksi (CSV)</button>
		</div>
	</section>

	<section>
		<h2 class="mb-2 px-1 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Lainnya</h2>
		<div class="card space-y-3">
			<button class="flex items-center gap-2 text-sm font-medium text-rose-600 dark:text-rose-400" onclick={resetChat}><Icon name="trash" size={16} /> Hapus riwayat chat</button>
			<div class="text-xs text-slate-500 dark:text-slate-400">
				<p>Chatnote v{__APP_VERSION__} · gratis, tanpa akun, tanpa server.</p>
				<p class="mt-1">Tips: <code>/note</code>, <code>/todo</code>, <code>/uang</code>, "rekap minggu ini", "saldo", "habis berapa buat makan bulan ini", "hapus terakhir".</p>
			</div>
		</div>
	</section>
</div>
