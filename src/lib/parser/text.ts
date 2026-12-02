/** Utilitas teks kecil yang dipakai beberapa modul parser. */

/** Huruf kecil, buang tanda baca, rapikan spasi. */
export function normalize(text: string): string {
	return text
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^\p{L}\p{N}\s]/gu, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

/** Rapikan sisa teks setelah potongan-potongan (nominal, tanggal) dibuang. */
export function cleanup(text: string): string {
	return text
		.replace(/,-/g, ' ')
		.replace(/\s+/g, ' ')
		.replace(/\s+([,.!?;:])/g, '$1')
		.replace(/^[\s,.;:!?\-+–—]+/, '')
		.replace(/[\s,;:\-–—]+$/, '')
		.trim();
}

export function escapeRegExp(s: string): string {
	return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
