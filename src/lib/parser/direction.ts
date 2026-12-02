/** Menentukan arah transaksi: pemasukan atau pengeluaran. */
import type { TxType } from './types';
import { normalize } from './text';

/** Kata kunci yang menandakan uang masuk. */
export const INCOME_KEYWORDS = [
	'transfer masuk',
	'uang masuk',
	'gaji',
	'gajian',
	'terima',
	'diterima',
	'nerima',
	'menerima',
	'dapat',
	'dapet',
	'mendapat',
	'masuk',
	'pemasukan',
	'bonus',
	'jual',
	'jualan',
	'menjual',
	'terjual',
	'penjualan',
	'thr',
	'komisi',
	'dividen',
	'cashback',
	'refund'
];

export interface DirectionMatch {
	type: TxType;
	/** 'sign' bila dari tanda +/-, 'keyword' bila dari kata kunci. */
	reason: 'sign' | 'keyword' | 'default';
	keyword?: string;
	/** Teks setelah tanda +/- di depan dibuang. */
	rest: string;
}

export function detectDirection(text: string): DirectionMatch {
	const trimmed = text.trimStart();
	if (trimmed.startsWith('+')) return { type: 'income', reason: 'sign', rest: trimmed.slice(1) };
	if (/^[-–—]\s*(?:rp|\d)/i.test(trimmed))
		return { type: 'expense', reason: 'sign', rest: trimmed.replace(/^[-–—]/, '') };

	const norm = ` ${normalize(text)} `;
	for (const kw of INCOME_KEYWORDS) {
		if (norm.includes(` ${kw} `)) return { type: 'income', reason: 'keyword', keyword: kw, rest: text };
	}
	return { type: 'expense', reason: 'default', rest: text };
}
