import { DEFAULT_CATEGORIES } from '../db/seed-data';
import type { CategoryRule, InputMode, ParseContext } from './types';

export const CATEGORIES: CategoryRule[] = DEFAULT_CATEGORIES.map((c) => ({
	id: `cat-${c.name.toLowerCase()}`,
	name: c.name,
	type: c.type,
	keywords: [...c.keywords],
	isFallback: c.isFallback
}));

/** Rabu, 2 Desember 2026 pukul 10.00 waktu lokal. */
export const NOW = new Date(2026, 11, 2, 10, 0, 0);

export function ctx(mode: InputMode = 'auto', categories = CATEGORIES): ParseContext {
	return { now: NOW, mode, categories };
}
