<script lang="ts">
	import { tick } from 'svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import ModeToggle from '$lib/components/ModeToggle.svelte';
	import ResultCard from '$lib/components/ResultCard.svelte';
	import EditTransactionSheet from '$lib/components/EditTransactionSheet.svelte';
	import EditNoteSheet from '$lib/components/EditNoteSheet.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import { chatMessages, transactions, notes, categoryById } from '$lib/stores/data';
	import { sendMessage, clearChat } from '$lib/services/chat';
	import { deleteEntry, restoreEntry, toggleTodo } from '$lib/services/entries';
	import { toast } from '$lib/stores/toast.svelte';
	import { formatTime } from '$lib/utils/format';
	import type { EntryRef, Note, Transaction } from '$lib/db';
	import type { InputMode } from '$lib/parser';

	let text = $state('');
	let mode = $state<InputMode>('auto');
	let sending = $state(false);
	let scroller: HTMLDivElement | undefined = $state();
	let inputEl: HTMLTextAreaElement | undefined = $state();

	let editTx = $state<Transaction | null>(null);
	let editNote = $state<Note | null>(null);
	let txOpen = $state(false);
	let noteOpen = $state(false);

	const txById = $derived(new Map($transactions.map((t) => [t.id, t])));
	const noteById = $derived(new Map($notes.map((n) => [n.id, n])));

	const EXAMPLES = ['makan siang 25rb', '+5jt gaji', 'kemarin bensin 20rb #motor', 'todo bayar listrik', 'rekap hari ini', 'saldo'];

	const PLACEHOLDER: Record<InputMode, string> = {
		auto: 'Ketik: makan 25rb',
		money: 'Contoh: bensin 20rb',
		note: 'Tulis catatan…',
		todo: 'Tulis to-do…'
	};

	async function scrollToBottom(smooth = true) {
		await tick();
		scroller?.scrollTo({ top: scroller.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
	}

	let lastCount = 0;
	$effect(() => {
		const n = $chatMessages.length;
		if (n !== lastCount) {
			const first = lastCount === 0;
			lastCount = n;
			void scrollToBottom(!first);
		}
	});

	async function submit(e?: Event) {
		e?.preventDefault();
		const value = text.trim();
		if (!value || sending) return;
		sending = true;
		text = '';
		resize();
		try {
			await sendMessage(value, { mode });
		} catch (err) {
			console.error(err);
			toast.show('Gagal menyimpan. Coba lagi.');
			text = value;
		} finally {
			sending = false;
			inputEl?.focus();
		}
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
			e.preventDefault();
			void submit();
		}
	}

	function resize() {
		if (!inputEl) return;
		inputEl.style.height = 'auto';
		inputEl.style.height = Math.min(inputEl.scrollHeight, 140) + 'px';
	}

	async function remove(ref: EntryRef) {
		await deleteEntry(ref);
		toast.show('Entri dihapus.', { label: 'Urungkan', run: () => void restoreEntry(ref) });
	}

	async function confirmClear() {
		if (confirm('Hapus semua riwayat chat? Transaksi & note tidak ikut terhapus.')) await clearChat();
	}

	function openEdit(ref: EntryRef) {
		if (ref.table === 'transactions') {
			editTx = txById.get(ref.id) ?? null;
			txOpen = !!editTx;
		} else {
			editNote = noteById.get(ref.id) ?? null;
			noteOpen = !!editNote;
		}
	}
</script>

<PageHeader title="Chatnote" subtitle="Asisten pencatat pribadi">
	{#snippet actions()}
		{#if $chatMessages.length}
			<button class="rounded-full p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" onclick={confirmClear} aria-label="Hapus riwayat chat">
				<Icon name="trash" />
			</button>
		{/if}
	{/snippet}
</PageHeader>

<div bind:this={scroller} class="min-h-0 flex-1 overflow-y-auto px-3 py-4">
	{#if $chatMessages.length === 0}
		<div class="mx-auto mt-6 max-w-sm text-center">
			<div class="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-3xl dark:bg-emerald-900/40">📝</div>
			<h2 class="text-lg font-semibold">Halo! Mau catat apa hari ini?</h2>
			<p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
				Ketik bebas seperti chat. Ada nominal → jadi transaksi, tanpa nominal → jadi note. Semua data tersimpan di perangkat ini.
			</p>
			<div class="mt-4 flex flex-wrap justify-center gap-2">
				{#each EXAMPLES as ex (ex)}
					<button class="chip chip-off bg-white dark:bg-slate-900" onclick={() => { text = ex; inputEl?.focus(); }}>{ex}</button>
				{/each}
			</div>
		</div>
	{/if}

	<ul class="space-y-3">
		{#each $chatMessages as msg (msg.id)}
			<li class="flex {msg.role === 'user' ? 'justify-end' : 'justify-start'}">
				{#if msg.role === 'user'}
					<div class="max-w-[80%] rounded-2xl rounded-br-md bg-emerald-600 px-3 py-2 text-white shadow-sm">
						<p class="whitespace-pre-wrap break-words">{msg.text}</p>
						<p class="mt-0.5 text-right text-[10px] text-emerald-100">{formatTime(msg.createdAt)}</p>
					</div>
				{:else}
					<div class="max-w-[88%] space-y-2">
						{#if msg.ref}
							{@const tx = msg.ref.table === 'transactions' ? txById.get(msg.ref.id) : null}
							{@const note = msg.ref.table === 'notes' ? noteById.get(msg.ref.id) : null}
							{#if tx || note}
								<ResultCard
									{tx}
									{note}
									category={tx?.categoryId ? $categoryById.get(tx.categoryId) : null}
									onedit={() => openEdit(msg.ref!)}
									ondelete={() => remove(msg.ref!)}
									ontoggle={() => note && toggleTodo(note.id)}
								/>
							{:else}
								<div class="rounded-2xl border border-dashed border-slate-300 px-3 py-2 text-sm text-slate-400 dark:border-slate-700">Entri sudah dihapus.</div>
							{/if}
						{:else}
							<div
								class="rounded-2xl rounded-bl-md px-3 py-2 shadow-sm {msg.variant === 'error'
									? 'bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-200'
									: 'bg-white dark:bg-slate-900'}"
							>
								<p class="whitespace-pre-wrap break-words text-sm">{msg.text}</p>
								<p class="mt-0.5 text-[10px] text-slate-400">{formatTime(msg.createdAt)}</p>
							</div>
						{/if}
					</div>
				{/if}
			</li>
		{/each}
	</ul>
</div>

<form class="flex items-end gap-2 border-t border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-950" onsubmit={submit}>
	<ModeToggle bind:mode />
	<textarea
		bind:this={inputEl}
		bind:value={text}
		{onkeydown}
		oninput={resize}
		rows="1"
		enterkeyhint="send"
		placeholder={PLACEHOLDER[mode]}
		aria-label="Ketik pesan"
		class="max-h-36 min-h-11 flex-1 resize-none rounded-3xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-base outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900"
	></textarea>
	<button
		type="submit"
		disabled={!text.trim() || sending}
		class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white disabled:opacity-40"
		aria-label="Kirim"
	>
		<Icon name="send" />
	</button>
</form>

<EditTransactionSheet bind:open={txOpen} tx={editTx} />
<EditNoteSheet bind:open={noteOpen} note={editNote} />
