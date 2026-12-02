import { describe, expect, it } from 'vitest';
import {
	formatDate,
	formatDateRelative,
	formatRupiah,
	formatRupiahShort,
	formatRupiahSigned,
	parseRupiahInput
} from './format';

const nb = (s: string) => s.replace(/ /g, ' ');

describe('format', () => {
	it('formatRupiah memakai Intl id-ID', () => {
		expect(nb(formatRupiah(25000))).toBe('Rp 25.000');
		expect(nb(formatRupiah(1500000))).toBe('Rp 1.500.000');
		expect(nb(formatRupiah(0))).toBe('Rp 0');
	});
	it('formatRupiahSigned', () => {
		expect(nb(formatRupiahSigned(25000, 'income'))).toBe('+Rp 25.000');
		expect(nb(formatRupiahSigned(25000, 'expense'))).toBe('−Rp 25.000');
	});
	it('formatRupiahShort', () => {
		expect(formatRupiahShort(25000)).toBe('25rb');
		expect(formatRupiahShort(1500000)).toBe('1,5jt');
		expect(formatRupiahShort(2000000000)).toBe('2M');
		expect(formatRupiahShort(500)).toBe('500');
	});
	it('formatDate', () => {
		expect(formatDate('2026-12-02')).toMatch(/2 Des 2026/);
	});
	it('formatDateRelative', () => {
		const now = new Date(2026, 11, 2);
		expect(formatDateRelative('2026-12-02', now)).toBe('Hari ini');
		expect(formatDateRelative('2026-12-01', now)).toBe('Kemarin');
		expect(formatDateRelative('2026-11-30', now)).toMatch(/30 Nov 2026/);
	});
	it.each([
		['25000', 25000],
		['25.000', 25000],
		['Rp 25.000', 25000],
		['25rb', 25000],
		['1,5jt', 1500000],
		['abc', null],
		['', null]
	])('parseRupiahInput(%s) → %s', (s, v) => {
		expect(parseRupiahInput(s)).toBe(v);
	});
});
