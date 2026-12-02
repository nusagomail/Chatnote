<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js';
	import { formatRupiah, formatRupiahShort } from '$lib/utils/format';
	import { theme } from '$lib/stores/theme.svelte';
	import type { MonthPoint } from '$lib/services/stats';

	Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

	let { data }: { data: MonthPoint[] } = $props();
	let canvas: HTMLCanvasElement | undefined = $state();
	let chart: Chart<'bar'> | null = null;

	$effect(() => {
		if (!canvas) return;
		const labels = data.map((d) => d.label);
		const income = data.map((d) => d.income);
		const expense = data.map((d) => d.expense);
		const text = theme.isDark ? '#94a3b8' : '#64748b';
		const grid = theme.isDark ? '#1e293b' : '#e2e8f0';
		if (chart) chart.destroy();
		chart = new Chart(canvas, {
			type: 'bar',
			data: {
				labels,
				datasets: [
					{ label: 'Masuk', data: income, backgroundColor: '#10b981', borderRadius: 4 },
					{ label: 'Keluar', data: expense, backgroundColor: '#f43f5e', borderRadius: 4 }
				]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				scales: {
					x: { ticks: { color: text }, grid: { display: false } },
					y: { ticks: { color: text, callback: (v) => formatRupiahShort(Number(v)) }, grid: { color: grid }, beginAtZero: true }
				},
				plugins: {
					legend: { labels: { color: text, boxWidth: 12 } },
					tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${formatRupiah(ctx.parsed.y ?? 0)}` } }
				}
			}
		});
	});

	onDestroy(() => chart?.destroy());
</script>

<div class="h-52">
	<canvas bind:this={canvas} aria-label="Grafik tren bulanan pemasukan dan pengeluaran"></canvas>
</div>
