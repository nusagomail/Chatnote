/** Pencocokan kategori berdasarkan kata kunci + ekstraksi kata kunci untuk "belajar". */
import type { CategoryRule, TxType } from './types';
import { normalize } from './text';

export interface CategoryMatch {
	category: CategoryRule;
	keyword: string;
	score: number;
}

/** Panjang minimal kata kunci agar boleh cocok sebagai awalan kata ("makan" → "makanan"). */
const PREFIX_MIN = 4;

function scoreKeyword(normText: string, words: string[], keyword: string): number {
	const kw = normalize(keyword);
	if (!kw) return 0;
	if (` ${normText} `.includes(` ${kw} `)) return kw.length * 2 + 1;
	if (!kw.includes(' ') && kw.length >= PREFIX_MIN && words.some((w) => w.startsWith(kw)))
		return kw.length * 2;
	return 0;
}

function compatible(cat: CategoryRule, type?: TxType): boolean {
	return !type || cat.type === 'both' || cat.type === type;
}

/**
 * Cari kategori paling cocok. Kata kunci yang lebih panjang/spesifik menang.
 * Bila `type` diberikan, hanya kategori yang sesuai jenisnya yang dipertimbangkan.
 */
export function matchCategory(
	text: string,
	categories: CategoryRule[],
	type?: TxType
): CategoryMatch | null {
	const normText = normalize(text);
	const words = normText.split(' ').filter(Boolean);
	let best: CategoryMatch | null = null;

	for (const category of categories) {
		if (category.isFallback || !compatible(category, type)) continue;
		const candidates = [category.name, ...category.keywords];
		for (const keyword of candidates) {
			const score = scoreKeyword(normText, words, keyword);
			if (score > 0 && (!best || score > best.score)) best = { category, keyword: normalize(keyword), score };
		}
	}
	return best;
}

export function findFallbackCategory(categories: CategoryRule[]): CategoryRule | null {
	return (
		categories.find((c) => c.isFallback) ??
		categories.find((c) => c.name.toLowerCase() === 'lainnya') ??
		null
	);
}

/** Cari kategori dari nama yang diketik user (untuk pertanyaan "habis berapa buat X"). */
export function findCategoryByTerm(term: string, categories: CategoryRule[]): CategoryRule | null {
	const t = normalize(term);
	if (!t) return null;
	const byName = categories.find((c) => normalize(c.name) === t);
	if (byName) return byName;
	return matchCategory(t, categories)?.category ?? null;
}

const STOPWORDS = new Set([
	'beli', 'membeli', 'belanja', 'bayar', 'bayarin', 'membayar', 'buat', 'untuk', 'utk', 'bwt', 'bt',
	'di', 'ke', 'dari', 'dan', 'yang', 'yg', 'ini', 'itu', 'tadi', 'kemarin', 'sama', 'dengan', 'dgn',
	'pakai', 'pake', 'isi', 'top', 'up', 'topup', 'ongkos', 'biaya', 'harga', 'rp', 'ribu', 'juta',
	'rb', 'jt', 'k', 'sebuah', 'satu', 'dua', 'tiga', 'lagi', 'aja', 'saja', 'nih', 'dong', 'ya',
	'si', 'sang', 'para', 'the', 'pagi', 'siang', 'sore', 'malam', 'hari', 'minggu', 'bulan', 'tahun',
	'transfer', 'kirim', 'via', 'pas', 'waktu', 'jam', 'buat', 'my', 'aku', 'saya', 'gue', 'gw'
]);

/**
 * Ambil kata paling bermakna dari deskripsi untuk disimpan sebagai kata kunci
 * baru saat user mengoreksi kategori. Contoh: "beli bensin pertalite" → "bensin".
 */
export function extractKeyword(description: string): string | null {
	return significantWords(description)[0] ?? null;
}

/** Kata-kata bermakna (tanpa stopword/angka/kata sangat pendek). */
export function significantWords(text: string): string[] {
	return normalize(text)
		.split(' ')
		.filter((w) => w.length >= 3 && !/^\d+$/.test(w) && !STOPWORDS.has(w));
}
