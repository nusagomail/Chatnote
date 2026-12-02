import { describe, expect, it } from 'vitest';
import { useTestDb } from '../db/test-setup';
import { ensureSeeded } from '../db/seed';
import { categoriesRepo, chatRepo, notesRepo, transactionsRepo } from '../db/repositories';
import { sendMessage } from './chat';
import { updateTransaction, toggleTodo, deleteEntry, createNote } from './entries';

const { tick } = useTestDb();
const NOW = new Date(2026, 11, 2, 10);
const send = async (text: string, mode: 'auto' | 'money' | 'note' | 'todo' = 'auto') => {
	tick();
	return sendMessage(text, { mode, now: NOW });
};
const nb = (s: string) => s.replace(/ /g, ' ');

describe('sendMessage', () => {
	it('mencatat transaksi dan membalas dengan kartu', async () => {
		await ensureSeeded();
		const r = await send('makan siang 25rb #kantor');
		const txs = await transactionsRepo.list();
		expect(txs).toHaveLength(1);
		const makan = (await categoriesRepo.listOrdered()).find((c) => c.name === 'Makan')!;
		expect(txs[0]).toMatchObject({ amount: 25000, type: 'expense', date: '2026-12-02', categoryId: makan.id, tags: ['kantor'], rawInput: 'makan siang 25rb #kantor' });
		expect(r.bot).toMatchObject({ role: 'bot', variant: 'entry', ref: { table: 'transactions', id: txs[0].id } });
		expect(nb(r.bot!.text)).toBe('Pengeluaran Rp 25.000 dicatat di Makan.');
		expect((await chatRepo.recent()).map((m) => m.role)).toEqual(['user', 'bot']);
	});

	it('mencatat note dan to-do', async () => {
		await ensureSeeded();
		await send('ide aplikasi kasir #ide');
		await send('todo beli susu');
		const notes = await notesRepo.listAll();
		expect(notes.map((n) => [n.kind, n.text, n.tags])).toEqual([
			['todo', 'beli susu', []],
			['note', 'ide aplikasi kasir', ['ide']]
		]);
	});

	it('menjawab pertanyaan tanpa mencatat apa pun', async () => {
		await ensureSeeded();
		await send('gaji 5jt');
		await send('makan 50rb');
		const r = await send('saldo');
		expect(nb(r.bot!.text)).toContain('Rp 4.950.000');
		expect(r.bot!.variant).toBe('answer');
		const r2 = await send('habis berapa buat makan bulan ini');
		expect(nb(r2.bot!.text)).toContain('Rp 50.000');
		expect(await transactionsRepo.list()).toHaveLength(2);
	});

	it('hapus terakhir / batal menghapus entri terakhir (soft delete)', async () => {
		await ensureSeeded();
		await send('makan 20rb');
		await send('/note catatan');
		const r = await send('hapus terakhir');
		expect(r.bot!.text).toContain('catatan');
		expect(await notesRepo.list()).toHaveLength(0);
		await send('batal');
		expect(await transactionsRepo.list()).toHaveLength(0);
		const r3 = await send('batal');
		expect(r3.bot!.text).toBe('Tidak ada entri untuk dihapus.');
	});

	it('error untuk mode Uang tanpa nominal', async () => {
		await ensureSeeded();
		const r = await send('makan siang', 'money');
		expect(r.bot).toMatchObject({ variant: 'error' });
		expect(await transactionsRepo.list()).toHaveLength(0);
	});

	it('input kosong diabaikan', async () => {
		expect(await sendMessage('   ')).toEqual({ result: null, user: null, bot: null });
	});
});

describe('koreksi kategori (belajar)', () => {
	it('menyimpan kata kunci baru dan dipakai untuk input berikutnya', async () => {
		await ensureSeeded();
		await send('mancing di empang 50rb');
		const [tx] = await transactionsRepo.list();
		const cats = await categoriesRepo.listOrdered();
		expect(cats.find((c) => c.id === tx.categoryId)?.name).toBe('Lainnya');

		const hiburan = cats.find((c) => c.name === 'Hiburan')!;
		const res = await updateTransaction(tx.id, { categoryId: hiburan.id });
		expect(res.learnedKeyword).toBe('mancing');
		expect(res.transaction).toMatchObject({ categoryId: hiburan.id, keyword: 'mancing' });

		await send('mancing lagi 30rb');
		const latest = (await transactionsRepo.listAll())[0];
		expect(latest.categoryId).toBe(hiburan.id);
	});

	it('tidak belajar saat dipindah ke Lainnya', async () => {
		await ensureSeeded();
		await send('bensin 20rb');
		const [tx] = await transactionsRepo.list();
		const lainnya = (await categoriesRepo.fallback())!;
		const res = await updateTransaction(tx.id, { categoryId: lainnya.id });
		expect(res.learnedKeyword).toBeNull();
	});

	it('edit nominal dibulatkan & positif', async () => {
		await ensureSeeded();
		await send('bensin 20rb');
		const [tx] = await transactionsRepo.list();
		expect((await updateTransaction(tx.id, { amount: -15000.6 })).transaction?.amount).toBe(15001);
	});
});

describe('entries', () => {
	it('toggleTodo & deleteEntry', async () => {
		await ensureSeeded();
		await send('todo beli susu');
		const [n] = await notesRepo.list();
		expect((await toggleTodo(n.id))?.done).toBe(true);
		expect((await toggleTodo(n.id))?.done).toBe(false);
		expect(await deleteEntry({ table: 'notes', id: n.id })).toBe(true);
		expect(await notesRepo.list()).toHaveLength(0);
	});
});

describe('createNote', () => {
	it('mengambil tag & membuat to-do', async () => {
		const n = await createNote('beli susu #rumah', 'todo', NOW);
		expect(n).toMatchObject({ kind: 'todo', text: 'beli susu', tags: ['rumah'], date: '2026-12-02', done: false });
		expect(await createNote('  ', 'note')).toBeNull();
	});
});
