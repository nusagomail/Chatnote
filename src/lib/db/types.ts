/**
 * Bentuk record database. Semua record punya field sinkronisasi supaya
 * nanti bisa disinkronkan ke cloud (last-write-wins berdasarkan updatedAt).
 */
import type { CategoryType, TxType } from '../parser/types';

export interface SyncFields {
	/** UUID v4. */
	id: string;
	/** Epoch milidetik. */
	createdAt: number;
	updatedAt: number;
	/** Soft delete: null = aktif. */
	deletedAt: number | null;
}

export interface Transaction extends SyncFields {
	/** Integer rupiah, selalu positif. Arah ditentukan oleh `type`. */
	amount: number;
	type: TxType;
	/** Tanggal transaksi lokal YYYY-MM-DD. */
	date: string;
	categoryId: string | null;
	description: string;
	tags: string[];
	/** Kata kunci yang membuat kategori cocok (untuk fitur belajar). */
	keyword: string | null;
	/** Teks asli yang diketik user, bila dari chat. */
	rawInput: string | null;
}

export interface Note extends SyncFields {
	kind: 'note' | 'todo';
	text: string;
	tags: string[];
	done: boolean;
	doneAt: number | null;
	date: string;
	rawInput: string | null;
}

export interface Category extends SyncFields {
	name: string;
	type: CategoryType;
	icon: string;
	color: string;
	keywords: string[];
	isFallback: boolean;
	order: number;
}

export interface Budget extends SyncFields {
	categoryId: string;
	/** Batas per bulan, integer rupiah. */
	amount: number;
}

export interface Setting extends SyncFields {
	key: string;
	value: unknown;
}

export type EntryRef = { table: 'transactions' | 'notes'; id: string };

export interface ChatMessage extends SyncFields {
	role: 'user' | 'bot';
	text: string;
	/** Entri yang dibuat dari pesan ini (kartu hasil). */
	ref: EntryRef | null;
	/** Penanda gaya balasan bot. */
	variant: 'entry' | 'answer' | 'info' | 'error' | null;
}

export type NewRecord<T extends SyncFields> = Omit<T, keyof SyncFields> & Partial<Pick<T, 'id'>>;
