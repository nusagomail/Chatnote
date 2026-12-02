<script lang="ts">
	import { onMount } from 'svelte';
	import { notesRepo, settingsRepo, transactionsRepo, SETTING_KEYS, now } from '$lib/db';
	import { daysSince, shouldRemindBackup } from '$lib/services/reminder';
	import Icon from './Icon.svelte';

	let visible = $state(false);
	let days = $state<number | null>(null);

	async function check() {
		const [lastBackupAt, dismissedAt, txs, notes] = await Promise.all([
			settingsRepo.getValue<number | null>(SETTING_KEYS.lastBackupAt, null),
			settingsRepo.getValue<number | null>(SETTING_KEYS.backupReminderDismissedAt, null),
			transactionsRepo.list(),
			notesRepo.list()
		]);
		const firstDataAt = [...txs, ...notes].reduce<number | null>((m, r) => (m === null || r.createdAt < m ? r.createdAt : m), null);
		const t = now();
		visible = shouldRemindBackup({ now: t, lastBackupAt, dismissedAt, firstDataAt });
		days = daysSince(lastBackupAt, t);
	}

	async function dismiss() {
		visible = false;
		await settingsRepo.setValue(SETTING_KEYS.backupReminderDismissedAt, now());
	}

	onMount(() => {
		void check();
		const id = setInterval(check, 60 * 60 * 1000);
		const onVis = () => document.visibilityState === 'visible' && check();
		document.addEventListener('visibilitychange', onVis);
		return () => {
			clearInterval(id);
			document.removeEventListener('visibilitychange', onVis);
		};
	});
</script>

{#if visible}
	<div class="flex items-center gap-2 bg-amber-100 px-4 py-2 text-sm text-amber-900 dark:bg-amber-900/40 dark:text-amber-100" role="status">
		<Icon name="alert" size={18} class="shrink-0" />
		<p class="flex-1">
			{days === null ? 'Kamu belum pernah backup.' : `Backup terakhir ${days} hari lalu.`}
			Data hanya ada di perangkat ini.
		</p>
		<a href="/pengaturan#backup" class="font-semibold underline" onclick={() => (visible = false)}>Backup</a>
		<button onclick={dismiss} class="rounded p-1 hover:bg-amber-200 dark:hover:bg-amber-800" aria-label="Tutup pengingat">
			<Icon name="x" size={16} />
		</button>
	</div>
{/if}
