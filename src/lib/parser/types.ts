/**
 * Tipe-tipe publik parser. Modul ini murni (tanpa DOM / IndexedDB) supaya
 * mudah diuji dan bisa dipakai ulang oleh parser lain (mis. parser AI).
 */

export type TxType = 'income' | 'expense';
export type CategoryType = TxType | 'both';

/** Mode input dari tombol di samping kotak ketik. */
export type InputMode = 'auto' | 'money' | 'note' | 'todo';

export type Period = 'today' | 'week' | 'month';

/** Data kategori minimal yang dibutuhkan parser (bukan record DB penuh). */
export interface CategoryRule {
	id: string;
	name: string;
	type: CategoryType;
	keywords: string[];
	/** Kategori cadangan ("Lainnya") dipakai bila tidak ada kata kunci cocok. */
	isFallback?: boolean;
}

export interface ParseContext {
	now: Date;
	mode: InputMode;
	categories: CategoryRule[];
}

export type Query =
	| { type: 'recap'; period: Period }
	| { type: 'balance' }
	| {
			type: 'categorySpend';
			period: Period;
			/** Teks kategori sesuai ketikan user. */
			term: string;
			categoryId: string | null;
			categoryName: string | null;
	  };

interface BaseResult {
	/** 0..1 — seberapa yakin parser. Dipakai ParserChain untuk fallback. */
	confidence: number;
	/** Nama parser yang menghasilkan, mis. "rule" atau nanti "ai". */
	source: string;
}

export interface TransactionResult extends BaseResult {
	kind: 'transaction';
	/** Integer rupiah, selalu positif. */
	amount: number;
	type: TxType;
	/** Tanggal lokal format YYYY-MM-DD. */
	date: string;
	categoryId: string | null;
	categoryName: string;
	/** Kata kunci yang membuat kategori cocok (null bila jatuh ke "Lainnya"). */
	matchedKeyword: string | null;
	description: string;
	tags: string[];
}

export interface NoteResult extends BaseResult {
	kind: 'note' | 'todo';
	text: string;
	tags: string[];
	date: string;
}

export interface QueryResult extends BaseResult {
	kind: 'query';
	query: Query;
}

export interface CommandResult extends BaseResult {
	kind: 'command';
	command: 'undo';
}

export interface ErrorResult extends BaseResult {
	kind: 'error';
	message: string;
}

export type ParseResult = TransactionResult | NoteResult | QueryResult | CommandResult | ErrorResult;

/**
 * Kontrak parser. Parser berbasis aturan bersifat sinkron, tapi kontrak
 * mengizinkan Promise supaya parser AI (jaringan) bisa dipasang sebagai
 * fallback tanpa mengubah pemanggil.
 */
export interface Parser {
	readonly name: string;
	parse(input: string, ctx: ParseContext): ParseResult | null | Promise<ParseResult | null>;
}
