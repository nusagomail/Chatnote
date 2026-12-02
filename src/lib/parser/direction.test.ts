import { describe, expect, it } from 'vitest';
import { detectDirection } from './direction';

describe('detectDirection', () => {
	it('default pengeluaran', () => {
		expect(detectDirection('makan 20rb').type).toBe('expense');
	});
	it('awalan + berarti pemasukan', () => {
		const r = detectDirection('+50rb dari ibu');
		expect(r).toMatchObject({ type: 'income', reason: 'sign' });
		expect(r.rest).toBe('50rb dari ibu');
	});
	it('awalan - berarti pengeluaran eksplisit', () => {
		expect(detectDirection('-20rb parkir')).toMatchObject({ type: 'expense', reason: 'sign' });
	});
	it.each(['gaji 5jt', 'terima 100rb', 'dapat 50rb dari ibu', 'uang masuk 200rb', 'transfer masuk 1jt', 'bonus 500rb', 'jual sepatu 300rb', 'dapet thr 2jt'])(
		'"%s" → pemasukan',
		(text) => {
			expect(detectDirection(text)).toMatchObject({ type: 'income', reason: 'keyword' });
		}
	);
	it('tidak cocok sebagian kata', () => {
		expect(detectDirection('beli jualan teman').type).toBe('income'); // "jualan" memang kata kunci
		expect(detectDirection('makan di masakan padang').type).toBe('expense');
	});
});
