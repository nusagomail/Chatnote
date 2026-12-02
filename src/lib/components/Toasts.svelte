<script lang="ts">
	import { toast } from '$lib/stores/toast.svelte';
</script>

<div class="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
	{#each toast.items as t (t.id)}
		<div class="pointer-events-auto flex max-w-md items-center gap-3 rounded-xl bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg dark:bg-slate-100 dark:text-slate-900">
			<span class="flex-1">{t.text}</span>
			{#if t.action}
				<button
					class="font-semibold text-emerald-400 dark:text-emerald-700"
					onclick={async () => {
						await t.action!.run();
						toast.dismiss(t.id);
					}}>{t.action.label}</button
				>
			{/if}
		</div>
	{/each}
</div>
