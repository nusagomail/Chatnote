import type { Budget, Category, Transaction } from '../db/types';
import { DEFAULT_CATEGORIES } from '../db/seed-data';

export const CATS: Category[] = DEFAULT_CATEGORIES.map((c, i) => ({
	id: `cat-${c.name.toLowerCase()}`,
	name: c.name,
	type: c.type,
	icon: c.icon,
	color: c.color,
	keywords: c.keywords,
	isFallback: Boolean(c.isFallback),
	order: i,
	createdAt: 0,
	updatedAt: 0,
	deletedAt: null
}));

let n = 0;
export function tx(date: string, amount: number, categoryName: string, type: 'income' | 'expense' = 'expense', description = categoryName): Transaction {
	n++;
	return {
		id: `tx-${n}`,
		amount,
		type,
		date,
		categoryId: `cat-${categoryName.toLowerCase()}`,
		description,
		tags: [],
		keyword: null,
		rawInput: null,
		createdAt: n,
		updatedAt: n,
		deletedAt: null
	};
}

export function budget(categoryName: string, amount: number): Budget {
	return { id: `b-${categoryName}`, categoryId: `cat-${categoryName.toLowerCase()}`, amount, createdAt: 0, updatedAt: 0, deletedAt: null };
}
