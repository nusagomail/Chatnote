/** Ekspor transaksi ke CSV (RFC 4180, UTF-8 dengan BOM agar terbaca Excel). */
import type { Category, Transaction } from '../db/types';

const HEADER = ['Tanggal', 'Jenis', 'Kategori', 'Deskripsi', 'Nominal', 'Tag'];

function cell(v: string | number): string {
	const s = String(v);
	return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function transactionsToCSV(txs: Transaction[], categories: Category[]): string {
	const catName = new Map(categories.map((c) => [c.id, c.name]));
	const rows = [...txs]
		.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1))
		.map((t) => [
			t.date,
			t.type === 'income' ? 'Masuk' : 'Keluar',
			(t.categoryId && catName.get(t.categoryId)) || 'Lainnya',
			t.description,
			t.type === 'income' ? t.amount : -t.amount,
			t.tags.map((x) => `#${x}`).join(' ')
		]);
	return '﻿' + [HEADER, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
