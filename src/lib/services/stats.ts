/** Perhitungan statistik keuangan (fungsi murni, mudah diuji). */
import { addDays, toISODate } from '../parser/dates';
import type { Period } from '../parser/types';
import type { Budget, Category, Transaction } from '../db/types';

export type PeriodKey = Period | 'custom';

export interface DateRange {
	from: string;
	to: string;
}

/** Rentang tanggal untuk periode. Minggu dimulai hari Senin. */
export function getRange(period: PeriodKey, now: Date, custom?: DateRange): DateRange {
	const today = toISODate(now);
	switch (period) {
		case 'today':
			return { from: today, to: today };
		case 'week': {
			const dow = (now.getDay() + 6) % 7; // Senin = 0
			const start = addDays(now, -dow);
			return { from: toISODate(start), to: toISODate(addDays(start, 6)) };
		}
		case 'month': {
			const start = new Date(now.getFullYear(), now.getMonth(), 1);
			const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
			return { from: toISODate(start), to: toISODate(end) };
		}
		case 'custom': {
			if (!custom) return { from: today, to: today };
			return custom.from <= custom.to ? custom : { from: custom.to, to: custom.from };
		}
	}
}

export const PERIOD_LABEL: Record<PeriodKey, string> = {
	today: 'hari ini',
	week: 'minggu ini',
	month: 'bulan ini',
	custom: 'periode ini'
};

export function inRange(tx: Pick<Transaction, 'date'>, r: DateRange): boolean {
	return tx.date >= r.from && tx.date <= r.to;
}

export interface Summary {
	income: number;
	expense: number;
	balance: number;
	count: number;
}

export function summarize(txs: Transaction[]): Summary {
	let income = 0;
	let expense = 0;
	for (const t of txs) {
		if (t.type === 'income') income += t.amount;
		else expense += t.amount;
	}
	return { income, expense, balance: income - expense, count: txs.length };
}

export interface CategoryTotal {
	categoryId: string | null;
	name: string;
	color: string;
	icon: string;
	total: number;
	count: number;
}

export function byCategory(txs: Transaction[], categories: Category[], type: 'income' | 'expense' = 'expense'): CategoryTotal[] {
	const map = new Map<string | null, CategoryTotal>();
	const catById = new Map(categories.map((c) => [c.id, c]));
	const fallback = categories.find((c) => c.isFallback);
	for (const t of txs) {
		if (t.type !== type) continue;
		const cat = (t.categoryId && catById.get(t.categoryId)) || fallback;
		const key = cat?.id ?? null;
		const entry = map.get(key) ?? {
			categoryId: key,
			name: cat?.name ?? 'Lainnya',
			color: cat?.color ?? '#64748b',
			icon: cat?.icon ?? '📦',
			total: 0,
			count: 0
		};
		entry.total += t.amount;
		entry.count += 1;
		map.set(key, entry);
	}
	return [...map.values()].sort((a, b) => b.total - a.total);
}

export interface MonthPoint {
	/** YYYY-MM */
	month: string;
	label: string;
	income: number;
	expense: number;
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** Total masuk/keluar per bulan untuk `months` bulan terakhir (termasuk bulan ini). */
export function monthlyTrend(txs: Transaction[], now: Date, months = 6): MonthPoint[] {
	const points: MonthPoint[] = [];
	for (let i = months - 1; i >= 0; i--) {
		const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
		const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
		points.push({ month: key, label: `${MONTH_LABELS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`, income: 0, expense: 0 });
	}
	const idx = new Map(points.map((p, i) => [p.month, i]));
	for (const t of txs) {
		const i = idx.get(t.date.slice(0, 7));
		if (i === undefined) continue;
		if (t.type === 'income') points[i].income += t.amount;
		else points[i].expense += t.amount;
	}
	return points;
}

export interface BudgetStatus {
	budget: Budget;
	category: Category;
	spent: number;
	remaining: number;
	/** 0..∞ (1 = 100%). */
	ratio: number;
	level: 'ok' | 'warning' | 'over';
}

/** Status budget bulanan; `monthTxs` = transaksi bulan berjalan. */
export function budgetStatuses(budgets: Budget[], categories: Category[], monthTxs: Transaction[]): BudgetStatus[] {
	const catById = new Map(categories.map((c) => [c.id, c]));
	const out: BudgetStatus[] = [];
	for (const b of budgets) {
		const category = catById.get(b.categoryId);
		if (!category) continue;
		const spent = monthTxs
			.filter((t) => t.type === 'expense' && t.categoryId === b.categoryId)
			.reduce((s, t) => s + t.amount, 0);
		const ratio = b.amount > 0 ? spent / b.amount : 0;
		out.push({
			budget: b,
			category,
			spent,
			remaining: b.amount - spent,
			ratio,
			level: ratio > 1 ? 'over' : ratio >= 0.8 ? 'warning' : 'ok'
		});
	}
	return out.sort((a, b) => a.category.order - b.category.order);
}
