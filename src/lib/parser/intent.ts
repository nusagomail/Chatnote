/** Deteksi perintah ("hapus terakhir") dan pertanyaan ("rekap", "saldo", "habis berapa ..."). */
import type { CategoryRule, Period, Query } from './types';
import { findCategoryByTerm } from './category';
import { normalize } from './text';

export type ForcedMode = 'note' | 'todo' | 'money';

export interface PrefixMatch {
	mode: ForcedMode;
	rest: string;
}

/** Perintah garis miring "/note", "/todo", "/uang" dan awalan "todo ". */
export function detectPrefix(text: string): PrefixMatch | null {
	const slash = text.match(/^\s*\/(note|catat|catatan|todo|uang|duit|money)\b\s*:?\s*/i);
	if (slash) {
		const cmd = slash[1].toLowerCase();
		const mode: ForcedMode = cmd === 'todo' ? 'todo' : cmd === 'uang' || cmd === 'duit' || cmd === 'money' ? 'money' : 'note';
		return { mode, rest: text.slice(slash[0].length) };
	}
	const todo = text.match(/^\s*(?:todo|to-do|to do)\b\s*:?\s*/i);
	if (todo) return { mode: 'todo', rest: text.slice(todo[0].length) };
	return null;
}

export function detectUndo(text: string): boolean {
	const n = normalize(text);
	return /^(?:hapus (?:yang |yg )?terakhir|hapus entri terakhir|batal|batalkan|undo)$/.test(n);
}

function detectPeriod(n: string): Period | null {
	if (/\bhari ini\b/.test(n)) return 'today';
	if (/\bminggu ini\b|\bpekan ini\b/.test(n)) return 'week';
	if (/\bbulan ini\b/.test(n)) return 'month';
	return null;
}

function stripPeriod(s: string): string {
	return s.replace(/\b(?:hari|minggu|pekan|bulan) ini\b/g, ' ').replace(/\s+/g, ' ').trim();
}

export function detectQuery(text: string, categories: CategoryRule[]): Query | null {
	const n = normalize(text);
	if (!n) return null;

	// Rekap / ringkasan.
	const recap = n.match(/^(?:rekap|rekapan|ringkasan|laporan|summary)(?: (.*))?$/);
	if (recap) return { type: 'recap', period: detectPeriod(recap[1] ?? '') ?? 'month' };
	const totalPeriod = n.match(/^(?:total |berapa )?(?:pengeluaran|pemasukan|transaksi|keuangan) (hari ini|minggu ini|pekan ini|bulan ini)$/);
	if (totalPeriod) return { type: 'recap', period: detectPeriod(totalPeriod[1]) ?? 'month' };

	// Saldo.
	if (/^(?:(?:cek|lihat|liat|berapa|info) )?(?:sisa )?saldo(?: (?:ku|saya|sekarang|berapa|skrg|saat ini))*$/.test(n))
		return { type: 'balance' };
	if (/^sisa uang(?:ku)?(?: berapa)?$/.test(n)) return { type: 'balance' };

	// "habis berapa buat makan bulan ini", "pengeluaran buat transport minggu ini berapa".
	const spend =
		n.match(/^(?:habis|abis|keluar|spend|ngeluarin) berapa (?:(?:buat|untuk|utk|bwt|di|ke) )?(.+)$/) ??
		n.match(/^berapa (?:(?:total )?pengeluaran|yang keluar|yg keluar|habis|abis) (?:(?:buat|untuk|utk|bwt|di|ke) )?(.+)$/) ??
		n.match(/^(?:total )?pengeluaran (?:(?:buat|untuk|utk|bwt|di|ke) )(.+?)(?: berapa)?$/);
	if (spend) {
		const raw = spend[1].replace(/\bberapa\b/g, ' ');
		const period = detectPeriod(raw) ?? 'month';
		const term = stripPeriod(raw);
		if (!term) return null;
		const cat = findCategoryByTerm(term, categories);
		return {
			type: 'categorySpend',
			period,
			term,
			categoryId: cat?.id ?? null,
			categoryName: cat?.name ?? null
		};
	}
	return null;
}
