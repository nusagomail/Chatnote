<script lang="ts">
	let { tags, onselect }: { tags: string[]; onselect?: (tag: string) => void } = $props();
</script>

{#if tags.length}
	<div class="flex flex-wrap gap-1">
		{#each tags as tag (tag)}
			{#if onselect}
				<button class="rounded-full bg-sky-100 px-2 py-0.5 text-xs text-sky-800 dark:bg-sky-900/50 dark:text-sky-200" onclick={() => onselect(tag)}>#{tag}</button>
			{:else}
				<span class="rounded-full bg-sky-100 px-2 py-0.5 text-xs text-sky-800 dark:bg-sky-900/50 dark:text-sky-200">#{tag}</span>
			{/if}
		{/each}
	</div>
{/if}
