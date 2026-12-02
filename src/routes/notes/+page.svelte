<script lang="ts">
	import PageHeader from '$lib/components/PageHeader.svelte';
	import EditNoteSheet from '$lib/components/EditNoteSheet.svelte';
	import TagList from '$lib/components/TagList.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import { notes } from '$lib/stores/data';
	import { notesRepo, type Note } from '$lib/db';
	import { createNote, deleteEntry, restoreEntry, toggleTodo } from '$lib/services/entries';
	import { formatDateRelative } from '$lib/utils/format';
	import { toast } from '$lib/stores/toast.svelte';

	type Filter = 'all' | 'note' | 'todo' | 'done';
	let query = $state('');
	let tag = $state<string | null>(null);
	let filter = $state<Filter>('all');
	let results = $state<Note[]>([]);

	let editNote = $state<Note | null>(null);
	let editOpen = $state(false);
	let newText = $state('');
	let newKind = $state<'note' | 'todo'>('todo');

	// Cari ulang setiap kali data atau filter berubah (pencarian lewat repository).
	$effect(() => {
		void $notes;
		const q = query;
		const t = tag;
		let cancelled = false;
		notesRepo.search(q, t).then((r) => {
			if (!cancelled) results = r;
		});
		return () => {
			cancelled = true;
		};
	});

	const allTags = $derived([...new Set($notes.flatMap((n) => n.tags))].sort());
	const visible = $derived(
		results
			.filter((n) => {
				if (filter === 'note') return n.kind === 'note';
				if (filter === 'todo') return n.kind === 'todo' && !n.done;
				if (filter === 'done') return n.kind === 'todo' && n.done;
				return true;
			})
			// To-do belum selesai di atas, yang selesai di bawah.
			.sort((a, b) => Number(a.kind === 'todo' && a.done) - Number(b.kind === 'todo' && b.done))
	);
	const openTodos = $derived($notes.filter((n) => n.kind === 'todo' && !n.done).length);

	const FILTERS: { value: Filter; label: string }[] = [
		{ value: 'all', label: 'Semua' },
		{ value: 'todo', label: 'To-do' },
		{ value: 'note', label: 'Note' },
		{ value: 'done', label: 'Selesai' }
	];

	async function remove(n: Note) {
		const ref = { table: 'notes' as const, id: n.id };
		await deleteEntry(ref);
		toast.show(n.kind === 'todo' ? 'To-do dihapus.' : 'Note dihapus.', { label: 'Urungkan', run: () => void restoreEntry(ref) });
	}

	async function add(e: SubmitEvent) {
		e.preventDefault();
		if (await createNote(newText, newKind)) newText = '';
	}
</script>

<PageHeader title="Notes" subtitle={openTodos ? `${openTodos} to-do belum selesai` : 'Catatan & to-do'} />

<div class="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
	<label class="relative block">
		<span class="sr-only">Cari</span>
		<Icon name="search" size={18} class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
		<input type="search" class="field !mt-0 pl-10" placeholder="Cari note & to-do…" bind:value={query} />
	</label>

	<div class="flex gap-2 overflow-x-auto pb-1">
		{#each FILTERS as f (f.value)}
			<button class="chip {filter === f.value ? 'chip-on' : 'chip-off'}" onclick={() => (filter = f.value)}>{f.label}</button>
		{/each}
	</div>

	{#if allTags.length}
		<div class="flex gap-2 overflow-x-auto pb-1" aria-label="Filter tag">
			{#each allTags as t (t)}
				<button
					class="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium {tag === t ? 'bg-sky-600 text-white' : 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200'}"
					onclick={() => (tag = tag === t ? null : t)}
					aria-pressed={tag === t}>#{t}</button
				>
			{/each}
		</div>
	{/if}

	<form class="flex gap-2" onsubmit={add}>
		<button
			type="button"
			class="shrink-0 rounded-xl border border-slate-300 px-3 text-sm font-medium dark:border-slate-700"
			onclick={() => (newKind = newKind === 'todo' ? 'note' : 'todo')}
			aria-label="Jenis entri baru: {newKind === 'todo' ? 'To-do' : 'Note'}">{newKind === 'todo' ? '☑︎ To-do' : '📝 Note'}</button
		>
		<input class="field !mt-0 flex-1" placeholder={newKind === 'todo' ? 'Tambah to-do…' : 'Tambah note…'} bind:value={newText} />
		<button class="btn-primary !px-3" aria-label="Tambah" disabled={!newText.trim()}><Icon name="plus" /></button>
	</form>

	{#if visible.length === 0}
		<p class="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
			{query || tag ? 'Tidak ada yang cocok.' : 'Belum ada catatan. Ketik di Chat tanpa nominal, atau "todo …".'}
		</p>
	{/if}

	<ul class="space-y-2">
		{#each visible as n (n.id)}
			<li class="card flex items-start gap-3 !p-3">
				{#if n.kind === 'todo'}
					<button
						class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 {n.done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-400'}"
						aria-label={n.done ? `Tandai "${n.text}" belum selesai` : `Tandai "${n.text}" selesai`}
						onclick={() => toggleTodo(n.id)}
					>
						{#if n.done}<Icon name="check" size={16} stroke={3} />{/if}
					</button>
				{:else}
					<span class="mt-0.5 text-lg leading-none" aria-hidden="true">📝</span>
				{/if}
				<div class="min-w-0 flex-1">
					<button class="block w-full text-left" onclick={() => { editNote = n; editOpen = true; }}>
						<p class="whitespace-pre-wrap break-words text-sm {n.done ? 'text-slate-400 line-through' : ''}">{n.text}</p>
						<p class="mt-1 text-xs text-slate-500 dark:text-slate-400">{formatDateRelative(n.date)}</p>
					</button>
					{#if n.tags.length}<div class="mt-1"><TagList tags={n.tags} onselect={(t) => (tag = t)} /></div>{/if}
				</div>
				<div class="flex flex-col items-end gap-1">
					<button class="rounded-full p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950" onclick={() => remove(n)} aria-label="Hapus">
						<Icon name="trash" size={16} />
					</button>
				</div>
			</li>
		{/each}
	</ul>
</div>

<EditNoteSheet bind:open={editOpen} note={editNote} />
