import { describe, expect, it } from 'vitest';
import { answerQuery } from './answers';
import { CATS, budget, tx } from './fixtures';

const NOW = new Date(2026, 11, 2, 10);
const nb = (s: string) => s.replace(/ /g, ' ');
const TXS = [
	tx('2026-12-02', 25_000, 'Makan'),
	tx('2026-12-02', 20_000, 'Transportasi'),
	tx('2026-12-01', 5_000_000, 'Gaji', 'income'),
	tx('2026-11-30', 100_000, 'Makan'),
	tx('2026-11-15', 300_000, 'Tagihan')
];
const data = { transactions: TXS, categories: CATS, budgets: [budget('Makan', 1_000_000)], now: NOW };

describe('answerQuery', () => {
	it('saldo', () => {
		const a = nb(answerQuery({ type: 'balance' }, data));
		expect(a).toContain('Saldo kamu: Rp 4.555.000');
	});
	it('saldo tanpa data', () => {
		expect(answerQuery({ type: 'balance' }, { ...data, transactions: [] })).toContain('Belum ada transaksi');
	});
	it('rekap hari ini', () => {
		const a = nb(answerQuery({ type: 'recap', period: 'today' }, data));
		expect(a).toContain('Rekap hari ini');
		expect(a).toContain('Pengeluaran: Rp 45.000');
		expect(a).toContain('Pemasukan: Rp 0');
		expect(a).toContain('Makan: Rp 25.000');
	});
	it('rekap minggu ini (Senin 30 Nov – Minggu 6 Des)', () => {
		const a = nb(answerQuery({ type: 'recap', period: 'week' }, data));
		expect(a).toContain('Pengeluaran: Rp 145.000');
		expect(a).toContain('Pemasukan: Rp 5.000.000');
	});
	it('rekap bulan ini', () => {
		const a = nb(answerQuery({ type: 'recap', period: 'month' }, data));
		expect(a).toContain('Pengeluaran: Rp 45.000');
		expect(a).toContain('Jumlah transaksi: 3');
	});
	it('rekap kosong', () => {
		expect(answerQuery({ type: 'recap', period: 'today' }, { ...data, transactions: [] })).toContain('Belum ada transaksi hari ini');
	});
	it('habis berapa buat makan bulan ini + info budget', () => {
		const a = nb(
			answerQuery({ type: 'categorySpend', period: 'month', term: 'makan', categoryId: 'cat-makan', categoryName: 'Makan' }, data)
		);
		expect(a).toContain('Pengeluaran Makan bulan ini: Rp 25.000 (1 transaksi)');
		expect(a).toContain('terpakai 3%');
		expect(a).toContain('sisa Rp 975.000');
	});
	it('kategori tidak dikenal', () => {
		const a = answerQuery({ type: 'categorySpend', period: 'month', term: 'mancing', categoryId: null, categoryName: null }, data);
		expect(a).toContain('Kategori "mancing" tidak ditemukan');
	});
});
