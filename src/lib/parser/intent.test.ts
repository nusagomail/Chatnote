import { describe, expect, it } from 'vitest';
import { detectPrefix, detectQuery, detectUndo } from './intent';
import { CATEGORIES } from './test-fixtures';

const q = (text: string) => detectQuery(text, CATEGORIES);

describe('detectPrefix', () => {
	it.each([
		['/note ide aplikasi', 'note', 'ide aplikasi'],
		['/todo beli susu', 'todo', 'beli susu'],
		['/uang makan 20rb', 'money', 'makan 20rb'],
		['/NOTE: rapat', 'note', 'rapat'],
		['todo beli susu', 'todo', 'beli susu'],
		['Todo: telpon ibu', 'todo', 'telpon ibu'],
		['to-do cuci motor', 'todo', 'cuci motor']
	])('"%s" → %s', (text, mode, rest) => {
		expect(detectPrefix(text)).toEqual({ mode, rest });
	});
	it('bukan awalan', () => {
		expect(detectPrefix('todolist aplikasi')).toBeNull();
		expect(detectPrefix('makan 20rb')).toBeNull();
	});
});

describe('detectUndo', () => {
	it.each(['hapus terakhir', 'Hapus yang terakhir', 'batal', 'batalkan', 'undo', 'batal!'])('"%s"', (t) => {
		expect(detectUndo(t)).toBe(true);
	});
	it('kalimat lain tidak dianggap undo', () => {
		expect(detectUndo('batal beli tiket 100rb')).toBe(false);
		expect(detectUndo('hapus')).toBe(false);
	});
});

describe('detectQuery', () => {
	it.each([
		['rekap hari ini', 'today'],
		['Rekap minggu ini', 'week'],
		['rekap bulan ini', 'month'],
		['rekap', 'month'],
		['ringkasan hari ini', 'today'],
		['pengeluaran hari ini', 'today'],
		['total pengeluaran bulan ini', 'month']
	])('"%s" → rekap %s', (text, period) => {
		expect(q(text)).toEqual({ type: 'recap', period });
	});

	it.each(['saldo', 'Saldo?', 'cek saldo', 'berapa saldo', 'saldo berapa', 'sisa saldo', 'saldo saya sekarang'])(
		'"%s" → saldo',
		(text) => {
			expect(q(text)).toEqual({ type: 'balance' });
		}
	);

	it('habis berapa buat <kategori> bulan ini', () => {
		expect(q('habis berapa buat makan bulan ini')).toEqual({
			type: 'categorySpend',
			period: 'month',
			term: 'makan',
			categoryId: 'cat-makan',
			categoryName: 'Makan'
		});
	});

	it.each([
		['habis berapa untuk transportasi minggu ini', 'Transportasi', 'week'],
		['abis berapa buat bensin', 'Transportasi', 'month'],
		['berapa pengeluaran buat hiburan bulan ini?', 'Hiburan', 'month'],
		['pengeluaran untuk tagihan hari ini berapa', 'Tagihan', 'today']
	])('"%s" → %s (%s)', (text, categoryName, period) => {
		expect(q(text)).toMatchObject({ type: 'categorySpend', categoryName, period });
	});

	it('kategori tidak dikenal tetap jadi pertanyaan dengan categoryId null', () => {
		expect(q('habis berapa buat mancing bulan ini')).toMatchObject({
			type: 'categorySpend',
			term: 'mancing',
			categoryId: null
		});
	});

	it('kalimat biasa bukan pertanyaan', () => {
		expect(q('makan 20rb')).toBeNull();
		expect(q('ide: aplikasi rekap otomatis')).toBeNull();
		expect(q('saldo awal dompet 500rb')).toBeNull();
	});
});
