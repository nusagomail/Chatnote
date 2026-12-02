import { describe, expect, it } from 'vitest';
import { useTestDb } from './test-setup';
import {
	budgetsRepo,
	categoriesRepo,
	chatRepo,
	notesRepo,
	settingsRepo,
	transactionsRepo
} from './repositories';
import { ensureSeeded } from './seed';
import { exportBackup, markBackedUp, parseBackup, restoreBackup, BackupError } from './backup';
import { DEFAULT_CATEGORIES } from './seed-data';
import { uuid } from './uuid';

const { tick } = useTestDb();

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function newTx(over: Partial<Parameters<typeof transactionsRepo.create>[0]> = {}) {
	return transactionsRepo.create({
		amount: 25000,
		type: 'expense',
		date: '2026-12-02',
		categoryId: null,
		description: 'makan',
		tags: [],
		keyword: null,
		rawInput: null,
		...over
	});
}

describe('uuid', () => {
	it('format v4', () => {
		expect(uuid()).toMatch(UUID_RE);
		expect(uuid()).not.toBe(uuid());
	});
});

describe('BaseRepository', () => {
	it('create mengisi id UUID & timestamp', async () => {
		const tx = await newTx();
		expect(tx.id).toMatch(UUID_RE);
		expect(tx).toMatchObject({ createdAt: 1000, updatedAt: 1000, deletedAt: null });
		expect(await transactionsRepo.get(tx.id)).toEqual(tx);
	});

	it('update memperbarui updatedAt saja', async () => {
		const tx = await newTx();
		tick(50);
		const u = await transactionsRepo.update(tx.id, { amount: 30000 });
		expect(u).toMatchObject({ amount: 30000, createdAt: 1000, updatedAt: 1050 });
	});

	it('update id tidak ada → undefined', async () => {
		expect(await transactionsRepo.update('x', { amount: 1 })).toBeUndefined();
	});

	it('soft delete menyembunyikan tapi tidak menghapus', async () => {
		const tx = await newTx();
		tick();
		expect(await transactionsRepo.softDelete(tx.id)).toBe(true);
		expect(await transactionsRepo.get(tx.id)).toBeUndefined();
		expect(await transactionsRepo.list()).toEqual([]);
		const raw = await transactionsRepo.get(tx.id, { includeDeleted: true });
		expect(raw).toMatchObject({ deletedAt: 1001, updatedAt: 1001 });
		expect(await transactionsRepo.softDelete(tx.id)).toBe(false);
	});

	it('restore mengembalikan record', async () => {
		const tx = await newTx();
		await transactionsRepo.softDelete(tx.id);
		expect(await transactionsRepo.restore(tx.id)).toBe(true);
		expect(await transactionsRepo.get(tx.id)).toBeDefined();
	});

	it('changesSince termasuk record terhapus', async () => {
		const a = await newTx();
		tick(10);
		const b = await newTx();
		tick(10);
		await transactionsRepo.softDelete(a.id);
		const changes = await transactionsRepo.changesSince(1005);
		expect(changes.map((c) => c.id).sort()).toEqual([a.id, b.id].sort());
	});

	it('merge: last-write-wins', async () => {
		const tx = await newTx();
		const older = { ...tx, amount: 1, updatedAt: 500 };
		const newer = { ...tx, amount: 2, updatedAt: 5000 };
		expect(await transactionsRepo.merge([older])).toBe(0);
		expect((await transactionsRepo.get(tx.id))?.amount).toBe(25000);
		expect(await transactionsRepo.merge([newer])).toBe(1);
		expect((await transactionsRepo.get(tx.id))?.amount).toBe(2);
	});
});

describe('transactionsRepo', () => {
	it('listBetween inklusif, urut terbaru, tanpa yang dihapus', async () => {
		await newTx({ date: '2026-11-30', description: 'a' });
		tick();
		await newTx({ date: '2026-12-01', description: 'b' });
		tick();
		await newTx({ date: '2026-12-02', description: 'c' });
		tick();
		const d = await newTx({ date: '2026-12-01', description: 'd' });
		await newTx({ date: '2026-12-03', description: 'e' });
		const del = await newTx({ date: '2026-12-01', description: 'deleted' });
		await transactionsRepo.softDelete(del.id);
		const rows = await transactionsRepo.listBetween('2026-12-01', '2026-12-02');
		expect(rows.map((r) => r.description)).toEqual(['c', 'd', 'b']);
		expect(d.id).toBeTruthy();
	});
});

describe('notesRepo', () => {
	const mk = (text: string, tags: string[] = [], kind: 'note' | 'todo' = 'note') =>
		notesRepo.create({ kind, text, tags, done: false, doneAt: null, date: '2026-12-02', rawInput: null });

	it('setDone mencatat waktu', async () => {
		const n = await mk('beli susu', [], 'todo');
		tick(5);
		expect(await notesRepo.setDone(n.id, true)).toMatchObject({ done: true, doneAt: 1005 });
		expect(await notesRepo.setDone(n.id, false)).toMatchObject({ done: false, doneAt: null });
	});

	it('search full-text + filter tag', async () => {
		await mk('Ide aplikasi kasir warung', ['ide']);
		tick();
		await mk('Rapat klien besok pagi', ['kerja']);
		tick();
		await mk('Ide konten video', ['ide', 'konten']);
		expect((await notesRepo.search('ide')).map((n) => n.text)).toEqual(['Ide konten video', 'Ide aplikasi kasir warung']);
		expect((await notesRepo.search('kasir IDE')).length).toBe(1);
		expect((await notesRepo.search('', 'kerja')).map((n) => n.text)).toEqual(['Rapat klien besok pagi']);
		expect((await notesRepo.search('ide', 'konten')).length).toBe(1);
		expect((await notesRepo.search('konten')).length).toBe(1); // cocok lewat tag juga
		expect((await notesRepo.search('tidakada')).length).toBe(0);
	});
});

describe('seed & kategori', () => {
	it('ensureSeeded mengisi kategori default sekali saja', async () => {
		expect(await ensureSeeded()).toBe(true);
		expect(await ensureSeeded()).toBe(false);
		const cats = await categoriesRepo.listOrdered();
		expect(cats.map((c) => c.name)).toEqual(DEFAULT_CATEGORIES.map((c) => c.name));
		expect(cats.find((c) => c.name === 'Makan')?.keywords).toContain('bakso');
		expect((await categoriesRepo.fallback())?.name).toBe('Lainnya');
		for (const c of cats) expect(c.id).toMatch(UUID_RE);
	});

	it('toRules untuk parser', async () => {
		await ensureSeeded();
		const rules = await categoriesRepo.toRules();
		expect(rules[0]).toEqual({
			id: expect.any(String),
			name: 'Makan',
			type: 'expense',
			keywords: expect.any(Array),
			isFallback: false
		});
	});

	it('addKeyword tidak menduplikasi & menormalkan', async () => {
		await ensureSeeded();
		const hib = (await categoriesRepo.listOrdered()).find((c) => c.name === 'Hiburan')!;
		await categoriesRepo.addKeyword(hib.id, ' Mancing ');
		await categoriesRepo.addKeyword(hib.id, 'mancing');
		const updated = await categoriesRepo.get(hib.id);
		expect(updated!.keywords.filter((k) => k === 'mancing')).toHaveLength(1);
	});

	it('moveKeyword memindahkan dari kategori lain', async () => {
		await ensureSeeded();
		const cats = await categoriesRepo.listOrdered();
		const makan = cats.find((c) => c.name === 'Makan')!;
		const hib = cats.find((c) => c.name === 'Hiburan')!;
		await categoriesRepo.moveKeyword('kopi', hib.id);
		expect((await categoriesRepo.get(makan.id))!.keywords).not.toContain('kopi');
		expect((await categoriesRepo.get(hib.id))!.keywords).toContain('kopi');
	});
});

describe('budgetsRepo', () => {
	it('setBudget membuat, mengubah, dan menghapus', async () => {
		const b = await budgetsRepo.setBudget('cat-1', 1_000_000);
		expect(b).toMatchObject({ categoryId: 'cat-1', amount: 1_000_000 });
		await budgetsRepo.setBudget('cat-1', 1_500_000.4);
		expect(await budgetsRepo.list()).toHaveLength(1);
		expect((await budgetsRepo.forCategory('cat-1'))?.amount).toBe(1_500_000);
		expect(await budgetsRepo.setBudget('cat-1', 0)).toBeNull();
		expect(await budgetsRepo.forCategory('cat-1')).toBeUndefined();
	});
});

describe('settingsRepo', () => {
	it('get/set dengan default', async () => {
		expect(await settingsRepo.getValue('theme', 'system')).toBe('system');
		await settingsRepo.setValue('theme', 'dark');
		await settingsRepo.setValue('theme', 'light');
		expect(await settingsRepo.getValue('theme', 'system')).toBe('light');
		const rows = await settingsRepo.list();
		expect(rows).toHaveLength(1);
		expect(rows[0].id).toMatch(UUID_RE);
	});
});

describe('chatRepo', () => {
	it('recent urut lama → baru, dengan batas', async () => {
		for (let i = 0; i < 5; i++) {
			await chatRepo.create({ role: 'user', text: `m${i}`, ref: null, variant: null });
			tick();
		}
		expect((await chatRepo.recent(3)).map((m) => m.text)).toEqual(['m2', 'm3', 'm4']);
		await chatRepo.clear();
		expect(await chatRepo.recent()).toEqual([]);
	});
});

describe('backup & restore', () => {
	it('export → restore (replace) ke DB kosong menghasilkan data identik', async () => {
		await ensureSeeded();
		const tx = await newTx();
		await budgetsRepo.setBudget('cat-x', 500_000);
		await settingsRepo.setValue('theme', 'dark');
		const deleted = await newTx({ description: 'dihapus' });
		await transactionsRepo.softDelete(deleted.id);

		const backup = await exportBackup();
		const json = JSON.stringify(backup);
		expect(backup.app).toBe('chatnote');
		expect(backup.data.transactions).toHaveLength(2);

		await transactionsRepo.softDelete(tx.id);
		await newTx({ description: 'baru setelah backup' });
		const res = await restoreBackup(json, 'replace');
		expect(res.applied).toBe(res.total);
		const txs = await transactionsRepo.list();
		expect(txs.map((t) => t.description)).toEqual(['makan']);
		expect(await settingsRepo.getValue('theme', '')).toBe('dark');
		expect((await categoriesRepo.list()).length).toBe(DEFAULT_CATEGORIES.length);
	});

	it('restore merge mempertahankan data lokal & memakai yang terbaru', async () => {
		const tx = await newTx({ amount: 100 });
		const json = JSON.stringify(await exportBackup());
		tick(10);
		await transactionsRepo.update(tx.id, { amount: 200 }); // lokal lebih baru
		await newTx({ description: 'lokal' });
		await restoreBackup(json); // merge
		const txs = await transactionsRepo.list();
		expect(txs).toHaveLength(2);
		expect(txs.find((t) => t.id === tx.id)?.amount).toBe(200);
	});

	it('lastBackupAt tidak ditimpa oleh restore', async () => {
		await markBackedUp(111);
		const json = JSON.stringify(await exportBackup());
		await markBackedUp(999);
		await restoreBackup(json, 'replace');
		expect(await settingsRepo.getValue('lastBackupAt', 0)).toBe(999);
	});

	it('menolak file yang bukan backup', () => {
		expect(() => parseBackup('bukan json')).toThrow(BackupError);
		expect(() => parseBackup({ app: 'lain', version: 1, data: {} })).toThrow('bukan backup Chatnote');
		expect(() => parseBackup({ app: 'chatnote', version: 99, data: {} })).toThrow('lebih baru');
		expect(() => parseBackup({ app: 'chatnote', version: 1, data: { transactions: [{ id: 1 }] } })).toThrow('rusak');
	});
});

describe('chatRepo urutan', () => {
	it('pesan yang dibuat di milidetik yang sama tetap berurutan', async () => {
		for (let i = 0; i < 20; i++) await chatRepo.create({ role: i % 2 ? 'bot' : 'user', text: `m${i}`, ref: null, variant: null });
		expect((await chatRepo.recent()).map((m) => m.text)).toEqual(Array.from({ length: 20 }, (_, i) => `m${i}`));
	});
});
