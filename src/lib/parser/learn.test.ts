import { describe, expect, it } from 'vitest';
import { planKeywordLearning } from './learn';
import { CATEGORIES } from './test-fixtures';

describe('planKeywordLearning', () => {
	it('kata baru disimpan apa adanya', () => {
		expect(planKeywordLearning('mancing di empang', CATEGORIES, 'cat-hiburan')).toEqual({ keyword: 'mancing', moveFrom: [] });
	});
	it('kata kunci milik kategori lain + ada kata kedua → frasa dua kata', () => {
		expect(planKeywordLearning('kopi kenangan meeting', CATEGORIES, 'cat-hiburan')).toEqual({
			keyword: 'kopi kenangan',
			moveFrom: []
		});
	});
	it('hanya satu kata milik kategori lain → dipindah', () => {
		expect(planKeywordLearning('beli kopi', CATEGORIES, 'cat-hiburan')).toEqual({
			keyword: 'kopi',
			moveFrom: ['cat-makan']
		});
	});
	it('kata yang sudah milik kategori tujuan tidak dipindah', () => {
		expect(planKeywordLearning('bensin', CATEGORIES, 'cat-transportasi')).toEqual({ keyword: 'bensin', moveFrom: [] });
	});
	it('tanpa kata bermakna → null', () => {
		expect(planKeywordLearning('beli di', CATEGORIES, 'cat-hiburan')).toBeNull();
	});
});
