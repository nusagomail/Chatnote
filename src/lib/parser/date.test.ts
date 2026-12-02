import { describe, expect, it } from 'vitest';
import { extractDate } from './date';
import { NOW } from './test-fixtures';

const d = (text: string) => extractDate(text, NOW);

describe('extractDate', () => {
	it('default hari ini', () => {
		expect(d('makan 20rb')).toMatchObject({ date: '2026-12-02', matched: false });
	});

	it.each([
		['kemarin makan 20rb', '2026-12-01'],
		['kemaren makan', '2026-12-01'],
		['kmrn bensin', '2026-12-01'],
		['tadi makan', '2026-12-02'],
		['tadi pagi sarapan', '2026-12-02'],
		['barusan jajan', '2026-12-02'],
		['hari ini makan', '2026-12-02'],
		['2 hari lalu bensin', '2026-11-30'],
		['3 hari yang lalu', '2026-11-29'],
		['5 hari yg lalu', '2026-11-27'],
		['kemarin lusa', '2026-11-30'],
		['seminggu lalu', '2026-11-25'],
		['minggu lalu', '2026-11-25'],
		['tgl 1', '2026-12-01'],
		['tgl 2', '2026-12-02'],
		['tanggal 1 makan', '2026-12-01'],
		['tgl. 1', '2026-12-01'],
		['tgl 15/11', '2026-11-15'],
		['tgl 15-11-2025', '2025-11-15'],
		['tgl 3 november', '2026-11-03'],
		['tgl 3 nov 2025', '2025-11-03'],
		['tgl 25 des', '2025-12-25']
	])('"%s" → %s', (text, expected) => {
		expect(d(text).date).toBe(expected);
		expect(d(text).matched).toBe(true);
	});

	it('"tgl 5" yang belum lewat bulan ini dianggap bulan lalu', () => {
		expect(d('tgl 5').date).toBe('2026-11-05');
	});

	it('"tgl 31" di bulan 30 hari dijepit ke akhir bulan', () => {
		// 31 > 2 → bulan lalu (November, 30 hari)
		expect(d('tgl 31').date).toBe('2026-11-30');
	});

	it('pergantian tahun saat "tgl X" bulan lalu', () => {
		expect(extractDate('tgl 20', new Date(2027, 0, 5)).date).toBe('2026-12-20');
	});

	it('mengabaikan tanggal tidak valid', () => {
		expect(d('tgl 45').matched).toBe(false);
	});

	it('membuang ungkapan tanggal dari sisa teks', () => {
		expect(d('kemarin makan bakso').rest.trim()).toBe('makan bakso');
		expect(d('bensin 2 hari lalu 20rb').rest.replace(/\s+/g, ' ').trim()).toBe('bensin 20rb');
		expect(d('bayar kos tgl 1 1jt').rest.replace(/\s+/g, ' ').trim()).toBe('bayar kos 1jt');
	});

	it('membuang keterangan jam supaya tidak terbaca sebagai nominal', () => {
		expect(d('ngopi jam 19.30 25rb').rest.replace(/\s+/g, ' ').trim()).toBe('ngopi 25rb');
	});

	it('tidak salah mengenali "tadi" di dalam kata lain', () => {
		expect(d('aditadi').matched).toBe(false);
	});
});
