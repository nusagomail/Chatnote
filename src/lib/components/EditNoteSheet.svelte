<script lang="ts">
	import Sheet from './Sheet.svelte';
	import { updateNote } from '$lib/services/entries';
	import { toast } from '$lib/stores/toast.svelte';
	import type { Note } from '$lib/db';

	let { open = $bindable(false), note }: { open?: boolean; note: Note | null } = $props();

	let text = $state('');
	let kind = $state<'note' | 'todo'>('note');
	let tags = $state('');

	$effect(() => {
		if (open && note) {
			text = note.text;
			kind = note.kind;
			tags = note.tags.map((t) => `#${t}`).join(' ');
		}
	});

	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (!note || !text.trim()) return;
		const tagList = [...new Set(tags.split(/[\s,]+/).map((t) => t.replace(/^#/, '').toLowerCase()).filter(Boolean))];
		await updateNote(note.id, { text: text.trim(), kind, tags: tagList });
		open = false;
		toast.show(kind === 'todo' ? 'To-do diperbarui.' : 'Note diperbarui.');
	}
</script>

<Sheet bind:open title={kind === 'todo' ? 'Edit to-do' : 'Edit note'}>
	<form class="space-y-3" onsubmit={save}>
		<div class="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
			{#each [['note', 'Note'], ['todo', 'To-do']] as [v, label] (v)}
				<button
					type="button"
					class="rounded-lg py-2 text-sm font-medium {kind === v ? 'bg-white shadow dark:bg-slate-900' : 'text-slate-500'}"
					onclick={() => (kind = v as 'note' | 'todo')}>{label}</button
				>
			{/each}
		</div>
		<label class="block">
			<span class="field-label">Isi</span>
			<textarea class="field min-h-28" bind:value={text} required></textarea>
		</label>
		<label class="block">
			<span class="field-label">Tag</span>
			<input class="field" bind:value={tags} placeholder="#ide #kerja" />
		</label>
		<button class="btn-primary w-full" type="submit">Simpan</button>
	</form>
</Sheet>
