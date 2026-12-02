<script lang="ts">
	import { page } from '$app/state';
	import Icon, { type IconName } from './Icon.svelte';

	const tabs: { href: string; label: string; icon: IconName }[] = [
		{ href: '/', label: 'Chat', icon: 'chat' },
		{ href: '/keuangan', label: 'Keuangan', icon: 'wallet' },
		{ href: '/notes', label: 'Notes', icon: 'note' }
	];

	const active = (href: string) => (href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href));
</script>

<nav
	class="z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] dark:border-slate-800 dark:bg-slate-950"
	aria-label="Navigasi utama"
>
	<ul class="mx-auto flex max-w-lg">
		{#each tabs as tab (tab.href)}
			<li class="flex-1">
				<a
					href={tab.href}
					class="flex flex-col items-center gap-0.5 py-2 text-xs font-medium transition-colors {active(tab.href)
						? 'text-emerald-600 dark:text-emerald-400'
						: 'text-slate-500 dark:text-slate-400'}"
					aria-current={active(tab.href) ? 'page' : undefined}
				>
					<Icon name={tab.icon} size={22} />
					{tab.label}
				</a>
			</li>
		{/each}
	</ul>
</nav>
