import { describe, expect, it } from 'vitest';
import { RuleParser } from './rule-parser';
import type { ParseResult, TransactionResult, NoteResult } from './types';
import { CATEGORIES, ctx } from './test-fixtures';

const parser = new RuleParser();
const p = (text: string, mode: Parameters<typeof ctx>[0] = 'auto') => parser.parse(text, ctx(mode));
const tx = (text: string, mode: Parameters<typeof ctx>[0] = 'auto') => {
	const r = p(text, mode) as ParseResult;
	expect(r?.kind).toBe('transaction');
	return r as TransactionResult;
};
const note = (text: string, mode: Parameters<typeof ctx>[0] = 'auto') => {
	const r = p(text, mode) as ParseResult;
	expect(['note', 'todo']).toContain(r?.kind);
	return r as NoteResult;
};

describe('RuleParser — transaksi', () => {
	it('contoh lengkap', () => {
		expect(tx('makan siang 25rb #kantor')).toEqual({
			kind: 'transaction',
			amount: 25000,
			type: 'expense',
			date: '2026-12-02',
			categoryId: 'cat-makan',
			categoryName: 'Makan',
			matchedKeyword: 'makan siang',
			description: 'makan siang',
			tags: ['kantor'],
			confidence: 0.9,
			source: 'rule'
		});
	});

	it.each([
		['bakso 25rb', 25000],
		['bakso 25 ribu', 25000],
		['bakso 25k', 25000],
		['laptop 1,5jt', 1500000],
		['laptop 1.5 juta', 1500000],
		['bakso Rp25.000', 25000],
		['bakso 25000', 25000]
	])('nominal: "%s" → %d', (text, amount) => {
		expect(tx(text).amount).toBe(amount);
	});

	it('nominal selalu integer', () => {
		expect(Number.isInteger(tx('kopi 12,5rb').amount)).toBe(true);
		expect(tx('kopi 12,5rb').amount).toBe(12500);
	});

	describe('jenis', () => {
		it('default keluar', () => {
			expect(tx('bensin 20rb').type).toBe('expense');
		});
		it('awalan + → masuk', () => {
			const r = tx('+50rb dari ibu');
			expect(r.type).toBe('income');
			expect(r.description).toBe('dari ibu');
		});
		it.each(['gaji 5jt', 'terima 100rb dari klien', 'dapat 50rb', 'uang masuk 200rb', 'transfer masuk 1jt', 'bonus 500rb', 'jual sepatu bekas 300rb'])(
			'"%s" → masuk',
			(text) => {
				expect(tx(text).type).toBe('income');
			}
		);
		it('kategori pemasukan hasil belajar membalik jenis', () => {
			expect(tx('freelance 750rb')).toMatchObject({ type: 'income', categoryName: 'Gaji' });
		});
		it('pemasukan tidak masuk kategori pengeluaran', () => {
			expect(tx('jual sepatu bekas 300rb')).toMatchObject({ type: 'income', categoryName: 'Lainnya' });
		});
		it('gaji masuk ke kategori Gaji', () => {
			expect(tx('gaji november 5jt')).toMatchObject({ type: 'income', categoryName: 'Gaji', description: 'gaji november' });
		});
		it('awalan - tetap pengeluaran walau ada kata kunci kategori pemasukan', () => {
			expect(tx('-100rb bonus untuk ART')).toMatchObject({ type: 'expense' });
		});
	});

	describe('tanggal', () => {
		it.each([
			['makan 20rb', '2026-12-02'],
			['kemarin makan 20rb', '2026-12-01'],
			['tadi makan 20rb', '2026-12-02'],
			['bensin 20rb 2 hari lalu', '2026-11-30'],
			['bayar kos 1jt tgl 1', '2026-12-01'],
			['tgl 5 listrik 300rb', '2026-11-05']
		])('"%s" → %s', (text, date) => {
			expect(tx(text).date).toBe(date);
		});
		it('ungkapan tanggal tidak ikut ke deskripsi', () => {
			expect(tx('kemarin makan bakso 20rb').description).toBe('makan bakso');
			expect(tx('bayar kos 1jt tgl 1').description).toBe('bayar kos');
		});
		it('angka di "2 hari lalu" tidak dianggap nominal', () => {
			expect(tx('2 hari lalu parkir 5rb').amount).toBe(5000);
		});
	});

	describe('kategori', () => {
		it.each([
			['makan siang 25rb', 'Makan'],
			['bensin 20rb', 'Transportasi'],
			['beli baju 150rb', 'Belanja'],
			['bayar listrik 300rb', 'Tagihan'],
			['nonton bioskop 50rb', 'Hiburan'],
			['beli obat 35rb', 'Kesehatan'],
			['bayar spp 500rb', 'Pendidikan'],
			['sumbangan masjid 50rb', 'Lainnya']
		])('"%s" → %s', (text, categoryName) => {
			expect(tx(text).categoryName).toBe(categoryName);
		});
		it('tidak cocok → Lainnya, matchedKeyword null, confidence lebih rendah', () => {
			expect(tx('sumbangan 50rb')).toMatchObject({
				categoryId: 'cat-lainnya',
				categoryName: 'Lainnya',
				matchedKeyword: null,
				confidence: 0.6
			});
		});
		it('tanpa kategori cadangan tetap bernama Lainnya', () => {
			const r = parser.parse('sumbangan 50rb', { ...ctx(), categories: CATEGORIES.filter((c) => !c.isFallback && c.name !== 'Lainnya') });
			expect(r).toMatchObject({ categoryId: null, categoryName: 'Lainnya' });
		});
	});

	it('tag diambil dan dibuang dari deskripsi', () => {
		const r = tx('ngopi 30rb #kantor #lembur');
		expect(r.tags).toEqual(['kantor', 'lembur']);
		expect(r.description).toBe('ngopi');
	});

	it('deskripsi kosong diisi nama kategori', () => {
		expect(tx('25rb').description).toBe('Lainnya');
		expect(tx('+1jt').description).toBe('Lainnya');
	});

	it('sisa "Rp" dan ",-" tidak ikut deskripsi', () => {
		expect(tx('bayar air Rp 50.000,-').description).toBe('bayar air');
	});

	it('mode Uang memaksa transaksi', () => {
		expect(tx('catat makan 20rb', 'money').categoryName).toBe('Makan');
	});

	it('/uang memaksa transaksi walau berupa pertanyaan', () => {
		expect(tx('/uang saldo awal 500rb').amount).toBe(500000);
	});
});

describe('RuleParser — note & to-do', () => {
	it('tanpa nominal → note', () => {
		expect(note('ide: aplikasi kasir untuk warung')).toMatchObject({
			kind: 'note',
			text: 'ide: aplikasi kasir untuk warung',
			tags: [],
			date: '2026-12-02'
		});
	});

	it('note dengan tag', () => {
		expect(note('rapat dengan klien besok #kerja')).toMatchObject({ kind: 'note', text: 'rapat dengan klien besok', tags: ['kerja'] });
	});

	it('/note memaksa note walau ada nominal', () => {
		expect(note('/note harga laptop 15jt di toko A')).toMatchObject({ kind: 'note', text: 'harga laptop 15jt di toko A' });
	});

	it('/todo dan awalan "todo " → to-do', () => {
		expect(note('/todo beli susu')).toMatchObject({ kind: 'todo', text: 'beli susu' });
		expect(note('todo bayar listrik 300rb')).toMatchObject({ kind: 'todo', text: 'bayar listrik 300rb' });
	});

	it('mode Note / Todo dari tombol', () => {
		expect(note('makan 20rb', 'note').kind).toBe('note');
		expect(note('beli galon', 'todo')).toMatchObject({ kind: 'todo', text: 'beli galon' });
	});

	it('teks hanya tag tetap disimpan apa adanya', () => {
		expect(note('#ide')).toMatchObject({ text: '#ide', tags: ['ide'] });
	});

	it('/todo kosong → error', () => {
		expect(p('/todo')).toMatchObject({ kind: 'error' });
	});
});

describe('RuleParser — pertanyaan & perintah', () => {
	it('rekap', () => {
		expect(p('rekap hari ini')).toMatchObject({ kind: 'query', query: { type: 'recap', period: 'today' } });
		expect(p('rekap minggu ini')).toMatchObject({ kind: 'query', query: { type: 'recap', period: 'week' } });
		expect(p('rekap bulan ini')).toMatchObject({ kind: 'query', query: { type: 'recap', period: 'month' } });
	});
	it('saldo', () => {
		expect(p('saldo')).toMatchObject({ kind: 'query', query: { type: 'balance' } });
	});
	it('habis berapa buat makan bulan ini', () => {
		expect(p('habis berapa buat makan bulan ini')).toMatchObject({
			kind: 'query',
			query: { type: 'categorySpend', categoryName: 'Makan', period: 'month' }
		});
	});
	it('hapus terakhir / batal', () => {
		expect(p('hapus terakhir')).toMatchObject({ kind: 'command', command: 'undo' });
		expect(p('batal')).toMatchObject({ kind: 'command', command: 'undo' });
	});
	it('pertanyaan tidak diproses di mode paksa', () => {
		expect(p('saldo', 'note')).toMatchObject({ kind: 'note', text: 'saldo' });
		expect(p('/note batal')).toMatchObject({ kind: 'note', text: 'batal' });
	});
});

describe('RuleParser — kasus tepi', () => {
	it('input kosong → null', () => {
		expect(p('')).toBeNull();
		expect(p('   ')).toBeNull();
	});
	it('mode Uang tanpa nominal → error', () => {
		expect(p('makan siang', 'money')).toMatchObject({ kind: 'error' });
		expect(p('/uang makan siang')).toMatchObject({ kind: 'error' });
	});
	it('angka kecil tanpa satuan tidak membuat transaksi', () => {
		expect(p('beli 2 kopi')).toMatchObject({ kind: 'note' });
	});
	it('nominal eksplisit menang dari angka polos', () => {
		expect(tx('beli 2 kopi 30rb')).toMatchObject({ amount: 30000, description: 'beli 2 kopi' });
	});
	it('jam tidak terbaca sebagai nominal', () => {
		expect(tx('ngopi jam 19.30 25rb')).toMatchObject({ amount: 25000, description: 'ngopi' });
	});
});
