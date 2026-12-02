/**
 * Ekstraksi tanggal relatif berbahasa Indonesia.
 * Default hari ini; dukung "kemarin", "tadi", "2 hari lalu", "tgl 5", dll.
 */
import { addDays, daysInMonth, toISODate } from './dates';

export interface DateMatch {
	date: string;
	/** Teks setelah ungkapan tanggal/waktu dibuang. */
	rest: string;
	/** true bila ada ungkapan tanggal yang dikenali. */
	matched: boolean;
}

const MONTHS: Record<string, number> = {
	jan: 0, januari: 0,
	feb: 1, februari: 1, pebruari: 1,
	mar: 2, maret: 2,
	apr: 3, april: 3,
	mei: 4,
	jun: 5, juni: 5,
	jul: 6, juli: 6,
	agu: 7, agt: 7, ags: 7, agustus: 7, aug: 7,
	sep: 8, sept: 8, september: 8,
	okt: 9, oktober: 9, oct: 9,
	nov: 10, november: 10, nop: 10, nopember: 10,
	des: 11, desember: 11, dec: 11
};

const MONTH_ALT = Object.keys(MONTHS)
	.sort((a, b) => b.length - a.length)
	.join('|');

const TGL_RE = new RegExp(
	String.raw`\b(?:tgl|tanggal|tggl|tg)\.?\s*(\d{1,2})(?:\s*[/\-.]\s*(\d{1,2})(?:\s*[/\-.]\s*(\d{2,4}))?|\s+(${MONTH_ALT})(?:\s+(\d{4}))?)?\b`,
	'i'
);

const RELATIVE: { re: RegExp; days: (m: RegExpMatchArray) => number }[] = [
	{
		re: /\b(\d{1,3})\s*hari\s*(?:yang\s*|yg\s*)?(?:lalu|kemarin|sebelumnya|kebelakang)\b/i,
		days: (m) => -Number(m[1])
	},
	{ re: /\bkemarin\s+lusa\b/i, days: () => -2 },
	{ re: /\b(?:kemarin|kemaren|kmrn|kmarin|kmrin)\b/i, days: () => -1 },
	{ re: /\b(?:seminggu|1\s*minggu|minggu)\s*(?:yang\s*|yg\s*)?lalu\b/i, days: () => -7 },
	{
		re: /\b(?:tadi(?:\s+(?:pagi|siang|sore|malam))?|barusan|hari\s+ini|pagi\s+ini|siang\s+ini|sore\s+ini|malam\s+ini)\b/i,
		days: () => 0
	}
];

/** Jam (diabaikan, hanya dibuang dari deskripsi): "jam 7", "pukul 19.30". */
const TIME_RE = /\b(?:jam|pukul|pkl)\.?\s*\d{1,2}(?:[.:]\d{2})?\b/gi;

function resolveTgl(m: RegExpMatchArray, now: Date): Date | null {
	const day = Number(m[1]);
	if (day < 1 || day > 31) return null;

	let month: number | null = null;
	let year: number | null = null;
	if (m[2]) {
		month = Number(m[2]) - 1;
		if (month < 0 || month > 11) return null;
		if (m[3]) year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
	} else if (m[4]) {
		month = MONTHS[m[4].toLowerCase()];
		if (m[5]) year = Number(m[5]);
	}

	let y = year ?? now.getFullYear();
	let mo = month ?? now.getMonth();

	if (month === null) {
		// "tgl 5" yang masih di masa depan → bulan lalu.
		if (day > now.getDate()) {
			mo -= 1;
			if (mo < 0) {
				mo = 11;
				y -= 1;
			}
		}
	} else if (year === null) {
		// "tgl 5/12" yang masih di masa depan → tahun lalu.
		const candidate = new Date(y, mo, Math.min(day, daysInMonth(y, mo)));
		if (candidate > now) y -= 1;
	}

	return new Date(y, mo, Math.min(day, daysInMonth(y, mo)));
}

export function extractDate(text: string, now: Date): DateMatch {
	let rest = text.replace(TIME_RE, ' ');
	let date: Date | null = null;

	const tgl = rest.match(TGL_RE);
	if (tgl) {
		const d = resolveTgl(tgl, now);
		if (d) {
			date = d;
			rest = rest.replace(tgl[0], ' ');
		}
	}

	for (const { re, days } of RELATIVE) {
		const m = rest.match(re);
		if (!m) continue;
		if (!date) date = addDays(now, days(m));
		rest = rest.replace(m[0], ' ');
	}

	return { date: toISODate(date ?? now), rest, matched: date !== null };
}
