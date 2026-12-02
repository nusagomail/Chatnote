/** Kelola kategori dari halaman Pengaturan. */
import { budgetsRepo, categoriesRepo, transactionsRepo } from '../db/repositories';
import type { Category } from '../db/types';
import type { CategoryType } from '../parser/types';
import { normalize } from '../parser/text';

export class CategoryError extends Error {}

export interface CategoryInput {
	name: string;
	type: CategoryType;
	icon: string;
	color: string;
}

async function assertUniqueName(name: string, exceptId?: string) {
	const n = normalize(name);
	if (!n) throw new CategoryError('Nama kategori wajib diisi.');
	const all = await categoriesRepo.list();
	if (all.some((c) => c.id !== exceptId && normalize(c.name) === n)) throw new CategoryError(`Kategori "${name}" sudah ada.`);
}

export async function createCategory(input: CategoryInput): Promise<Category> {
	await assertUniqueName(input.name);
	const all = await categoriesRepo.list();
	const fallback = all.find((c) => c.isFallback);
	const maxOrder = Math.max(-1, ...all.filter((c) => !c.isFallback).map((c) => c.order));
	// Kategori baru disisipkan sebelum "Lainnya".
	if (fallback && fallback.order <= maxOrder + 1) await categoriesRepo.update(fallback.id, { order: maxOrder + 2 });
	return categoriesRepo.create({
		name: input.name.trim(),
		type: input.type,
		icon: input.icon.trim() || '🏷️',
		color: input.color,
		keywords: [],
		isFallback: false,
		order: maxOrder + 1
	});
}

export async function updateCategory(id: string, input: Partial<CategoryInput>): Promise<Category | undefined> {
	if (input.name !== undefined) await assertUniqueName(input.name, id);
	const patch: Partial<CategoryInput> = { ...input };
	if (patch.name !== undefined) patch.name = patch.name.trim();
	if (patch.icon !== undefined) patch.icon = patch.icon.trim() || '🏷️';
	return categoriesRepo.update(id, patch);
}

/** Hapus kategori: transaksinya dipindah ke "Lainnya", budget-nya dihapus. */
export async function deleteCategory(id: string): Promise<number> {
	const cat = await categoriesRepo.get(id);
	if (!cat) return 0;
	if (cat.isFallback) throw new CategoryError('Kategori "Lainnya" tidak bisa dihapus.');
	const fallback = await categoriesRepo.fallback();
	const txs = await transactionsRepo.listByCategory(id);
	for (const t of txs) await transactionsRepo.update(t.id, { categoryId: fallback?.id ?? null });
	const budget = await budgetsRepo.forCategory(id);
	if (budget) await budgetsRepo.softDelete(budget.id);
	await categoriesRepo.softDelete(id);
	return txs.length;
}

export async function addKeyword(categoryId: string, keyword: string): Promise<void> {
	if (!normalize(keyword)) return;
	await categoriesRepo.moveKeyword(keyword, categoryId);
}

export async function removeKeyword(categoryId: string, keyword: string): Promise<void> {
	await categoriesRepo.removeKeyword(categoryId, keyword);
}
