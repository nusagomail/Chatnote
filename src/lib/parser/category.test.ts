import { describe, expect, it } from 'vitest';
import { extractKeyword, findCategoryByTerm, findFallbackCategory, matchCategory } from './category';
import { CATEGORIES } from './test-fixtures';

const name = (text: string, type?: 'income' | 'expense') => matchCategory(text, CATEGORIES, type)?.category.name ?? null;

describe('matchCategory', () => {
	it.each([
		['makan siang', 'Makan'],
		['ngopi di kafe', 'Makan'],
		['bensin pertalite', 'Transportasi'],
		['parkir', 'Transportasi'],
		['gojek ke kantor', 'Transportasi'],
		['beli baju', 'Belanja'],
		['bayar listrik', 'Tagihan'],
		['token listrik', 'Tagihan'],
		['nonton bioskop', 'Hiburan'],
		['beli obat', 'Kesehatan'],
		['bayar spp', 'Pendidikan'],
		['gaji november', 'Gaji']
	])('"%s" → %s', (text, expected) => {
		expect(name(text)).toBe(expected);
	});

	it('tidak cocok → null', () => {
		expect(name('sumbangan masjid')).toBeNull();
	});

	it('cocok sebagai awalan kata untuk kata kunci ≥ 4 huruf', () => {
		expect(name('makanan kucing')).toBe('Makan');
	});

	it('kata kunci pendek harus utuh', () => {
		expect(name('tolong')).toBeNull(); // "tol" tidak boleh cocok
	});

	it('kata kunci lebih panjang/spesifik menang', () => {
		const m = matchCategory('tiket kereta', CATEGORIES);
		expect(m?.keyword).toBe('tiket kereta');
	});

	it('nama kategori juga dihitung sebagai kata kunci', () => {
		expect(name('pengeluaran kesehatan')).toBe('Kesehatan');
	});

	it('filter berdasarkan jenis transaksi', () => {
		expect(name('jual baju', 'income')).toBeNull();
		expect(name('bonus', 'income')).toBe('Gaji');
	});

	it('tidak pernah mengembalikan kategori cadangan', () => {
		expect(name('lainnya')).toBeNull();
	});

	it('menggunakan kata kunci hasil belajar', () => {
		const cats = CATEGORIES.map((c) => (c.name === 'Hiburan' ? { ...c, keywords: [...c.keywords, 'mancing'] } : c));
		expect(matchCategory('mancing di empang', cats)?.category.name).toBe('Hiburan');
	});
});

describe('findFallbackCategory', () => {
	it('menemukan Lainnya', () => {
		expect(findFallbackCategory(CATEGORIES)?.name).toBe('Lainnya');
	});
	it('mencari berdasarkan nama bila tidak ada flag', () => {
		const cats = CATEGORIES.map((c) => ({ ...c, isFallback: false }));
		expect(findFallbackCategory(cats)?.name).toBe('Lainnya');
	});
});

describe('findCategoryByTerm', () => {
	it('mencocokkan nama kategori', () => {
		expect(findCategoryByTerm('Transportasi', CATEGORIES)?.name).toBe('Transportasi');
		expect(findCategoryByTerm('makan', CATEGORIES)?.name).toBe('Makan');
	});
	it('mencocokkan lewat kata kunci', () => {
		expect(findCategoryByTerm('bensin', CATEGORIES)?.name).toBe('Transportasi');
	});
	it('tidak dikenal → null', () => {
		expect(findCategoryByTerm('zzz', CATEGORIES)).toBeNull();
	});
});

describe('extractKeyword', () => {
	it.each([
		['beli bensin pertalite', 'bensin'],
		['bayar kos', 'kos'],
		['mancing di empang', 'mancing'],
		['top up gopay', 'gopay'],
		['beli 2 buah', 'buah']
	])('"%s" → %s', (text, expected) => {
		expect(extractKeyword(text)).toBe(expected);
	});
	it('null bila tidak ada kata bermakna', () => {
		expect(extractKeyword('beli di')).toBeNull();
	});
});
