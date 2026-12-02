import { describe, expect, it } from 'vitest';
import { budgetStatuses, byCategory, getRange, monthlyTrend, summarize } from './stats';
import { CATS, budget, tx } from './fixtures';

const NOW = new Date(2026, 11, 2, 10); // Rabu

describe('getRange', () => {
	it('hari ini', () => expect(getRange('today', NOW)).toEqual({ from: '2026-12-02', to: '2026-12-02' }));
	it('minggu ini (Senin–Minggu)', () => expect(getRange('week', NOW)).toEqual({ from: '2026-11-30', to: '2026-12-06' }));
	it('minggu ini saat hari Minggu', () =>
		expect(getRange('week', new Date(2026, 11, 6))).toEqual({ from: '2026-11-30', to: '2026-12-06' }));
	it('bulan ini', () => expect(getRange('month', NOW)).toEqual({ from: '2026-12-01', to: '2026-12-31' }));
	it('februari', () => expect(getRange('month', new Date(2028, 1, 10))).toEqual({ from: '2028-02-01', to: '2028-02-29' }));
	it('custom dibalik bila terbalik', () =>
		expect(getRange('custom', NOW, { from: '2026-12-10', to: '2026-12-01' })).toEqual({ from: '2026-12-01', to: '2026-12-10' }));
});

describe('summarize', () => {
	it('menghitung masuk/keluar/saldo', () => {
		expect(summarize([tx('2026-12-01', 5_000_000, 'Gaji', 'income'), tx('2026-12-01', 25_000, 'Makan'), tx('2026-12-02', 20_000, 'Transportasi')])).toEqual({
			income: 5_000_000,
			expense: 45_000,
			balance: 4_955_000,
			count: 3
		});
	});
	it('kosong', () => expect(summarize([])).toEqual({ income: 0, expense: 0, balance: 0, count: 0 }));
});

describe('byCategory', () => {
	it('mengelompokkan & mengurutkan pengeluaran', () => {
		const r = byCategory([tx('2026-12-01', 25_000, 'Makan'), tx('2026-12-01', 30_000, 'Makan'), tx('2026-12-01', 100_000, 'Tagihan'), tx('2026-12-01', 1, 'Gaji', 'income')], CATS);
		expect(r.map((c) => [c.name, c.total, c.count])).toEqual([
			['Tagihan', 100_000, 1],
			['Makan', 55_000, 2]
		]);
	});
	it('kategori terhapus/tidak dikenal masuk Lainnya', () => {
		const t = { ...tx('2026-12-01', 5000, 'Makan'), categoryId: 'tidak-ada' };
		expect(byCategory([t], CATS)[0].name).toBe('Lainnya');
	});
});

describe('monthlyTrend', () => {
	it('6 bulan terakhir termasuk bulan ini', () => {
		const pts = monthlyTrend([tx('2026-12-01', 10, 'Makan'), tx('2026-11-15', 20, 'Makan'), tx('2026-11-20', 100, 'Gaji', 'income'), tx('2026-01-01', 999, 'Makan')], NOW);
		expect(pts.map((p) => p.month)).toEqual(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']);
		expect(pts[4]).toMatchObject({ label: 'Nov 26', income: 100, expense: 20 });
		expect(pts[5]).toMatchObject({ income: 0, expense: 10 });
	});
	it('melewati pergantian tahun', () => {
		expect(monthlyTrend([], new Date(2027, 0, 5), 3).map((p) => p.month)).toEqual(['2026-11', '2026-12', '2027-01']);
	});
});

describe('budgetStatuses', () => {
	it('menghitung pemakaian & level', () => {
		const txs = [tx('2026-12-01', 850_000, 'Makan'), tx('2026-12-01', 600_000, 'Transportasi'), tx('2026-12-01', 100_000, 'Hiburan')];
		const r = budgetStatuses([budget('Makan', 1_000_000), budget('Transportasi', 500_000), budget('Hiburan', 500_000)], CATS, txs);
		expect(r.map((s) => [s.category.name, s.spent, s.level])).toEqual([
			['Makan', 850_000, 'warning'],
			['Transportasi', 600_000, 'over'],
			['Hiburan', 100_000, 'ok']
		]);
		expect(r[1].remaining).toBe(-100_000);
	});
});
