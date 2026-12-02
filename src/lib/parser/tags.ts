/** Ambil semua "#kata" sebagai tag (huruf kecil, unik, urut kemunculan). */
const TAG_RE = /(^|[^\p{L}\p{N}_&])#([\p{L}\p{N}_-]+)/gu;

export function extractTags(text: string): string[] {
	const seen = new Set<string>();
	for (const m of text.matchAll(TAG_RE)) seen.add(m[2].toLowerCase());
	return [...seen];
}

export function removeTags(text: string): string {
	return text.replace(TAG_RE, '$1');
}
