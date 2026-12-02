<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Chart, DoughnutController, ArcElement, Tooltip } from 'chart.js';
	import { formatRupiah } from '$lib/utils/format';
	import { theme } from '$lib/stores/theme.svelte';
	import type { CategoryTotal } from '$lib/services/stats';

	Chart.register(DoughnutController, ArcElement, Tooltip);

	let { data }: { data: CategoryTotal[] } = $props();
	let canvas: HTMLCanvasElement | undefined = $state();
	let chart: Chart<'doughnut'> | null = null;

	const total = $derived(data.reduce((s, d) => s + d.total, 0));

	$effect(() => {
		if (!canvas) return;
		const labels = data.map((d) => `${d.icon} ${d.name}`);
		const values = data.map((d) => d.total);
		const colors = data.map((d) => d.color);
		const border = theme.isDark ? '#0f172a' : '#ffffff';
		if (!chart) {
			chart = new Chart(canvas, {
				type: 'doughnut',
				data: { labels, datasets: [{ data: values, backgroundColor: colors, borderColor: border, borderWidth: 2 }] },
				options: {
					cutout: '68%',
					responsive: true,
					maintainAspectRatio: false,
					plugins: {
						legend: { display: false },
						tooltip: { callbacks: { label: (ctx) => ` ${formatRupiah(ctx.parsed)}` } }
					}
				}
			});
		} else {
			chart.data.labels = labels;
			chart.data.datasets[0].data = values;
			chart.data.datasets[0].backgroundColor = colors;
			chart.data.datasets[0].borderColor = border;
			chart.update();
		}
	});

	onDestroy(() => chart?.destroy());
</script>

<div class="flex items-center gap-4">
	<div class="relative h-36 w-36 shrink-0">
		<canvas bind:this={canvas} aria-label="Grafik pengeluaran per kategori"></canvas>
		<div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
			<span class="text-[10px] text-slate-500 dark:text-slate-400">Total</span>
			<span class="text-xs font-bold tabular-nums">{formatRupiah(total)}</span>
		</div>
	</div>
	<ul class="min-w-0 flex-1 space-y-1.5 text-sm">
		{#each data.slice(0, 6) as d (d.categoryId)}
			<li class="flex items-center gap-2">
				<span class="h-2.5 w-2.5 shrink-0 rounded-full" style="background:{d.color}"></span>
				<span class="min-w-0 flex-1 truncate">{d.name}</span>
				<span class="text-xs tabular-nums text-slate-500 dark:text-slate-400">{total ? Math.round((d.total / total) * 100) : 0}%</span>
			</li>
		{/each}
	</ul>
</div>
