import { describe, expect, it } from 'vitest';
import { useTestDb } from '../db/test-setup';
import { ensureSeeded } from '../db/seed';
import { budgetsRepo, categoriesRepo, transactionsRepo } from '../db/repositories';
import { addKeyword, createCategory, deleteCategory, updateCategory, CategoryError } from './categories';
import { sendMessage } from './chat';

useTestDb();
const NOW = new Date(2026, 11, 2, 10);

describe('services/categories', () => {
	it('membuat kategori baru sebelum Lainnya', async () => {
		await ensureSeeded();
		const c = await createCategory({ name: 'Hewan', type: 'expense', icon: '🐱', color: '#000000' });
		const names = (await categoriesRepo.listOrdered()).map((x) => x.name);
		expect(names.at(-1)).toBe('Lainnya');
		expect(names.at(-2)).toBe('Hewan');
		expect(c.keywords).toEqual([]);
	});

	it('menolak nama duplikat/kosong', async () => {
		await ensureSeeded();
		await expect(createCategory({ name: 'makan', type: 'expense', icon: '', color: '#000' })).rejects.toThrow(CategoryError);
		await expect(createCategory({ name: '  ', type: 'expense', icon: '', color: '#000' })).rejects.toThrow('wajib');
		const hib = (await categoriesRepo.listOrdered()).find((c) => c.name === 'Hiburan')!;
		await expect(updateCategory(hib.id, { name: 'Makan' })).rejects.toThrow('sudah ada');
		expect((await updateCategory(hib.id, { name: ' Hiburan & Hobi ' }))?.name).toBe('Hiburan & Hobi');
	});

	it('kata kunci baru langsung dipakai parser', async () => {
		await ensureSeeded();
		const c = await createCategory({ name: 'Hewan', type: 'expense', icon: '🐱', color: '#000' });
		await addKeyword(c.id, 'Whiskas');
		await sendMessage('whiskas 60rb', { now: NOW });
		expect((await transactionsRepo.list())[0].categoryId).toBe(c.id);
	});

	it('hapus kategori memindahkan transaksi ke Lainnya & menghapus budget', async () => {
		await ensureSeeded();
		await sendMessage('bensin 20rb', { now: NOW });
		const trans = (await categoriesRepo.listOrdered()).find((c) => c.name === 'Transportasi')!;
		await budgetsRepo.setBudget(trans.id, 500_000);
		expect(await deleteCategory(trans.id)).toBe(1);
		const fallback = await categoriesRepo.fallback();
		expect((await transactionsRepo.list())[0].categoryId).toBe(fallback!.id);
		expect(await budgetsRepo.forCategory(trans.id)).toBeUndefined();
		await expect(deleteCategory(fallback!.id)).rejects.toThrow('tidak bisa dihapus');
	});
});
