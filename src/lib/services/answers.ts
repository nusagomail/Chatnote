/** Menyusun jawaban teks untuk pertanyaan di chat (fungsi murni). */
import type { Query } from '../parser/types';
import type { Budget, Category, Transaction } from '../db/types';
import { budgetStatuses, byCategory, getRange, inRange, PERIOD_LABEL, summarize } from './stats';
import { formatDate, formatRupiah } from '../utils/format';

export interface AnswerData {
	transactions: Transaction[];
	categories: Category[];
	budgets: Budget[];
	now: Date;
}

function rangeLabel(from: string, to: string): string {
	return from === to ? formatDate(from) : `${formatDate(from)} – ${formatDate(to)}`;
}

export function answerQuery(query: Query, data: AnswerData): string {
	const { transactions, categories, budgets, now } = data;

	if (query.type === 'balance') {
		const s = summarize(transactions);
		if (s.count === 0) return 'Belum ada transaksi. Saldo kamu Rp 0.';
		return [
			`Saldo kamu: ${formatRupiah(s.balance)}`,
			`Total masuk ${formatRupiah(s.income)} · total keluar ${formatRupiah(s.expense)}`
		].join('\n');
	}

	const range = getRange(query.period, now);
	const label = PERIOD_LABEL[query.period];
	const inPeriod = transactions.filter((t) => inRange(t, range));

	if (query.type === 'recap') {
		const s = summarize(inPeriod);
		const header = `Rekap ${label} (${rangeLabel(range.from, range.to)})`;
		if (s.count === 0) return `${header}\nBelum ada transaksi ${label}.`;
		const lines = [
			header,
			`Pemasukan: ${formatRupiah(s.income)}`,
			`Pengeluaran: ${formatRupiah(s.expense)}`,
			`Selisih: ${formatRupiah(s.balance)}`,
			`Jumlah transaksi: ${s.count}`
		];
		const top = byCategory(inPeriod, categories).slice(0, 3);
		if (top.length) {
			lines.push('', 'Pengeluaran terbesar:');
			for (const c of top) lines.push(`${c.icon} ${c.name}: ${formatRupiah(c.total)}`);
		}
		return lines.join('\n');
	}

	// categorySpend
	if (!query.categoryId) {
		const names = categories.map((c) => c.name).join(', ');
		return `Kategori "${query.term}" tidak ditemukan.\nKategori yang ada: ${names}.`;
	}
	const cat = categories.find((c) => c.id === query.categoryId);
	const name = cat?.name ?? query.categoryName ?? query.term;
	const rows = inPeriod.filter((t) => t.type === 'expense' && t.categoryId === query.categoryId);
	const total = rows.reduce((s, t) => s + t.amount, 0);
	const lines = [
		rows.length
			? `Pengeluaran ${name} ${label}: ${formatRupiah(total)} (${rows.length} transaksi)`
			: `Belum ada pengeluaran ${name} ${label}.`
	];
	const budget = budgets.find((b) => b.categoryId === query.categoryId);
	if (budget && cat) {
		const monthRange = getRange('month', now);
		const [status] = budgetStatuses([budget], [cat], transactions.filter((t) => inRange(t, monthRange)));
		const pct = Math.round(status.ratio * 100);
		lines.push(
			status.remaining >= 0
				? `Budget bulan ini ${formatRupiah(budget.amount)} — terpakai ${pct}%, sisa ${formatRupiah(status.remaining)}.`
				: `Budget bulan ini ${formatRupiah(budget.amount)} — terlampaui ${formatRupiah(-status.remaining)} (${pct}%).`
		);
	}
	return lines.join('\n');
}
