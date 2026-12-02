import { describe, expect, it } from 'vitest';
import { extractAmount, findAmounts, parseNumber } from './amount';

describe('parseNumber', () => {
	it.each([
		['25000', 25000],
		['25.000', 25000],
		['25,000', 25000],
		['1.500.000', 1500000],
		['1,500,000', 1500000],
		['1,5', 1.5],
		['1.5', 1.5],
		['2,25', 2.25],
		['1.500.000,50', 1500000.5],
		['1,500,000.50', 1500000.5]
	])('%s → %d', (raw, expected) => {
		expect(parseNumber(raw)).toBe(expected);
	});
});

describe('extractAmount', () => {
	it.each([
		['25rb', 25000],
		['25 rb', 25000],
		['25ribu', 25000],
		['25 ribu', 25000],
		['25k', 25000],
		['25K', 25000],
		['1,5jt', 1500000],
		['1.5 juta', 1500000],
		['1,5 juta', 1500000],
		['2jt', 2000000],
		['Rp25.000', 25000],
		['Rp 25.000', 25000],
		['rp25000', 25000],
		['Rp. 25.000,-', 25000],
		['Rp 1.250.000', 1250000],
		['25000', 25000],
		['25.000', 25000],
		['1.500rb', 1500000],
		['2,5 miliar', 2500000000],
		['12,5rb', 12500]
	])('"%s" → %d', (text, expected) => {
		expect(extractAmount(text)?.value).toBe(expected);
	});

	it('menemukan nominal di tengah kalimat', () => {
		expect(extractAmount('makan siang 25rb di warteg')?.value).toBe(25000);
		expect(extractAmount('bayar listrik Rp150.000 bulan ini')?.value).toBe(150000);
	});

	it('mendahulukan nominal eksplisit dibanding angka polos', () => {
		const m = extractAmount('beli 2 kopi 30rb');
		expect(m?.value).toBe(30000);
		expect(m?.raw).toBe('30rb');
	});

	it('mengabaikan angka kecil tanpa satuan', () => {
		expect(extractAmount('beli 2 kopi')).toBeNull();
		expect(extractAmount('rapat jam 3')).toBeNull();
	});

	it('mengembalikan null bila tidak ada nominal', () => {
		expect(extractAmount('ide bikin aplikasi')).toBeNull();
		expect(extractAmount('')).toBeNull();
	});

	it('tidak salah membaca huruf setelah angka sebagai satuan', () => {
		expect(extractAmount('beli 2 kain')).toBeNull();
		expect(extractAmount('3kopi')).toBeNull();
	});

	it('tidak membaca angka di dalam tag', () => {
		expect(extractAmount('catatan #2026')).toBeNull();
	});

	it('mencatat posisi dan teks asli', () => {
		const m = extractAmount('parkir 5rb');
		expect(m).toMatchObject({ raw: '5rb', index: 7, explicit: true });
	});

	it('findAmounts mengembalikan semua kandidat', () => {
		expect(findAmounts('bensin 20rb parkir 5rb').map((a) => a.value)).toEqual([20000, 5000]);
	});
});
