import { describe, expect, it } from 'vitest';
import { extractTags, removeTags } from './tags';

describe('tags', () => {
	it('mengambil semua #kata', () => {
		expect(extractTags('makan 20rb #kantor #Lembur')).toEqual(['kantor', 'lembur']);
	});
	it('unik dan urut kemunculan', () => {
		expect(extractTags('#a #b #a')).toEqual(['a', 'b']);
	});
	it('mendukung angka, garis bawah, dan strip', () => {
		expect(extractTags('#trip-bali #q4_2026')).toEqual(['trip-bali', 'q4_2026']);
	});
	it('tidak ada tag', () => {
		expect(extractTags('tanpa tag')).toEqual([]);
	});
	it('tidak menganggap # di tengah kata sebagai tag', () => {
		expect(extractTags('C#sharp')).toEqual([]);
	});
	it('removeTags membuang tag', () => {
		expect(removeTags('beli kopi #kantor').trim()).toBe('beli kopi');
	});
});
