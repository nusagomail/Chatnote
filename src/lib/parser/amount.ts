/**
 * Ekstraksi nominal rupiah dari teks bebas.
 * Contoh: "25rb", "25 ribu", "25k", "1,5jt", "1.5 juta", "Rp25.000", "25000".
 */

export interface AmountMatch {
	/** Integer rupiah. */
	value: number;
	/** Potongan teks asli yang dikenali sebagai nominal. */
	raw: string;
	index: number;
	/** true bila ada "Rp" atau satuan (rb/jt/k) — lebih meyakinkan. */
	explicit: boolean;
}

const MULTIPLIERS: Record<string, number> = {
	k: 1_000,
	rb: 1_000,
	rbu: 1_000,
	ribu: 1_000,
	jt: 1_000_000,
	jta: 1_000_000,
	juta: 1_000_000,
	miliar: 1_000_000_000,
	milyar: 1_000_000_000
};

/**
 * Nominal tanpa "Rp" dan tanpa satuan di bawah angka ini dianggap bukan uang
 * (mis. "beli 2 kopi", "tgl 5").
 */
export const MIN_BARE_AMOUNT = 100;

const AMOUNT_RE =
	/(?<![\p{L}\p{N}#/])(rp\.?\s*)?(\d+(?:[.,]\d+)*)\s*(miliar|milyar|ribu|juta|jta|rbu|rb|jt|k)?(?![\p{L}\p{N}])/giu;

/**
 * Ubah string angka bergaya Indonesia/Inggris menjadi number.
 * - "25.000" / "25,000" / "1.500.000" → pemisah ribuan
 * - "1,5" / "1.5" / "2,25" → desimal (1–2 digit setelah pemisah tunggal)
 * - "1.500.000,50" → titik ribuan, koma desimal
 */
export function parseNumber(raw: string): number {
	const seps = raw.match(/[.,]/g) ?? [];
	if (seps.length === 0) return Number(raw);

	const lastIdx = Math.max(raw.lastIndexOf('.'), raw.lastIndexOf(','));
	const lastSep = raw[lastIdx];
	const after = raw.slice(lastIdx + 1);
	const distinct = new Set(seps);

	let decimalSep: string | null;
	if (distinct.size === 2) decimalSep = lastSep;
	else if (seps.length > 1) decimalSep = null;
	else decimalSep = after.length === 3 ? null : lastSep;

	if (decimalSep === null) return Number(raw.replace(/[.,]/g, ''));

	const intPart = raw.slice(0, lastIdx).replace(/[.,]/g, '');
	return Number(`${intPart || '0'}.${after}`);
}

/** Semua kandidat nominal dalam teks, urut kemunculan. */
export function findAmounts(text: string): AmountMatch[] {
	const out: AmountMatch[] = [];
	for (const m of text.matchAll(AMOUNT_RE)) {
		const [raw, rp, num, unit] = m;
		const mult = unit ? MULTIPLIERS[unit.toLowerCase()] : 1;
		const value = Math.round(parseNumber(num) * mult);
		if (!Number.isFinite(value) || value <= 0) continue;
		const explicit = Boolean(rp || unit);
		if (!explicit && value < MIN_BARE_AMOUNT) continue;
		out.push({ value, raw: raw.trimEnd(), index: m.index ?? 0, explicit });
	}
	return out;
}

/**
 * Pilih nominal terbaik: kandidat eksplisit (Rp / satuan) didahulukan,
 * lalu yang muncul paling awal.
 */
export function extractAmount(text: string): AmountMatch | null {
	const all = findAmounts(text);
	return all.find((a) => a.explicit) ?? all[0] ?? null;
}

/** Buang potongan nominal dari teks. */
export function removeAmount(text: string, match: AmountMatch): string {
	return text.slice(0, match.index) + ' ' + text.slice(match.index + match.raw.length);
}
