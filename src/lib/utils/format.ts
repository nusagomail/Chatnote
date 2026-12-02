/** Format angka & tanggal untuk tampilan (bahasa Indonesia). */
import { fromISODate, toISODate, addDays } from '../parser/dates';

const rupiahFmt = new Intl.NumberFormat('id-ID', {
	style: 'currency',
	currency: 'IDR',
	minimumFractionDigits: 0,
	maximumFractionDigits: 0
});
const numberFmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
const decimalFmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });

/** "Rp 25.000" (spasi tak-putus mengikuti Intl). */
export function formatRupiah(n: number): string {
	return rupiahFmt.format(Math.round(n));
}

/** "Rp25.000" / "-Rp25.000" dengan tanda opsional. */
export function formatRupiahSigned(n: number, type: 'income' | 'expense'): string {
	return `${type === 'income' ? '+' : '−'}${formatRupiah(Math.abs(n))}`;
}

export function formatNumber(n: number): string {
	return numberFmt.format(n);
}

/** Ringkas untuk sumbu grafik: 25rb, 1,5jt, 2M. */
export function formatRupiahShort(n: number): string {
	const abs = Math.abs(n);
	const sign = n < 0 ? '-' : '';
	if (abs >= 1e9) return `${sign}${decimalFmt.format(abs / 1e9)}M`;
	if (abs >= 1e6) return `${sign}${decimalFmt.format(abs / 1e6)}jt`;
	if (abs >= 1e3) return `${sign}${decimalFmt.format(abs / 1e3)}rb`;
	return `${sign}${numberFmt.format(abs)}`;
}

const dateFmt = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const dateShortFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });
const timeFmt = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' });
const monthFmt = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' });

/** "Rab, 2 Des 2026". */
export function formatDate(iso: string): string {
	return dateFmt.format(fromISODate(iso));
}

export function formatDateShort(iso: string): string {
	return dateShortFmt.format(fromISODate(iso));
}

/** "Hari ini" / "Kemarin" / "Rab, 2 Des 2026". */
export function formatDateRelative(iso: string, now = new Date()): string {
	if (iso === toISODate(now)) return 'Hari ini';
	if (iso === toISODate(addDays(now, -1))) return 'Kemarin';
	return formatDate(iso);
}

export function formatTime(ms: number): string {
	return timeFmt.format(new Date(ms));
}

/** "Desember 2026". */
export function formatMonth(iso: string): string {
	return monthFmt.format(fromISODate(iso));
}

/** Ubah input user "25.000" / "25rb" menjadi integer rupiah (untuk form). */
export function parseRupiahInput(s: string): number | null {
	const clean = s.trim().toLowerCase().replace(/^rp\.?\s*/, '');
	const m = clean.match(/^(\d+(?:[.,]\d+)*)\s*(rb|ribu|k|jt|juta)?$/);
	if (!m) return null;
	const mult = m[2] ? (m[2].startsWith('j') ? 1e6 : 1e3) : 1;
	const seps = m[1].match(/[.,]/g) ?? [];
	let num: number;
	if (seps.length === 1 && m[1].split(/[.,]/)[1].length !== 3) num = Number(m[1].replace(',', '.'));
	else num = Number(m[1].replace(/[.,]/g, ''));
	const v = Math.round(num * mult);
	return Number.isFinite(v) ? v : null;
}
