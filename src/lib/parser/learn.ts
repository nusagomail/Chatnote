/** Memilih kata kunci yang dipelajari saat user mengoreksi kategori. */
import type { CategoryRule } from './types';
import { normalize } from './text';
import { significantWords } from './category';

export interface LearnPlan {
	keyword: string;
	/** Kategori lain yang saat ini memiliki kata kunci tersebut (akan dipindah). */
	moveFrom: string[];
}

/**
 * Aturan:
 * 1. Ambil kata bermakna pertama dari deskripsi (mis. "beli bensin" → "bensin").
 * 2. Bila kata itu sudah jadi kata kunci kategori lain dan ada kata kedua,
 *    simpan frasa dua kata (lebih spesifik → menang karena lebih panjang)
 *    supaya kata kunci umum milik kategori lain tidak "dicuri".
 * 3. Bila tidak ada kata kedua, kata tersebut dipindah ke kategori tujuan.
 */
export function planKeywordLearning(description: string, categories: CategoryRule[], targetId: string): LearnPlan | null {
	const words = significantWords(description);
	if (words.length === 0) return null;
	const owners = (kw: string) =>
		categories.filter((c) => c.id !== targetId && c.keywords.some((k) => normalize(k) === kw)).map((c) => c.id);

	const first = words[0];
	const firstOwners = owners(first);
	if (firstOwners.length === 0) return { keyword: first, moveFrom: [] };
	if (words.length >= 2) {
		const phrase = `${first} ${words[1]}`;
		return { keyword: phrase, moveFrom: owners(phrase) };
	}
	return { keyword: first, moveFrom: firstOwners };
}
