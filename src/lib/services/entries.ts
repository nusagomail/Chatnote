/** Operasi pada entri (transaksi / note) dari UI: edit, hapus, koreksi kategori. */
import { planKeywordLearning } from '../parser/learn';
import { extractTags, removeTags } from '../parser/tags';
import { cleanup } from '../parser/text';
import { toISODate } from '../parser/dates';
import { categoriesRepo, notesRepo, transactionsRepo } from '../db/repositories';
import type { EntryRef, Note, Transaction } from '../db/types';

export type TransactionPatch = Partial<Pick<Transaction, 'amount' | 'type' | 'date' | 'categoryId' | 'description' | 'tags'>>;

export interface UpdateTransactionResult {
	transaction: Transaction | undefined;
	/** Kata kunci yang baru dipelajari (bila kategori dikoreksi). */
	learnedKeyword: string | null;
}

/**
 * Ubah transaksi. Bila kategori diganti, app "belajar": kata dari deskripsi
 * disimpan sebagai kata kunci kategori baru.
 */
export async function updateTransaction(id: string, patch: TransactionPatch): Promise<UpdateTransactionResult> {
	const before = await transactionsRepo.get(id);
	if (!before) return { transaction: undefined, learnedKeyword: null };

	const clean: TransactionPatch = { ...patch };
	if (clean.amount !== undefined) clean.amount = Math.abs(Math.round(clean.amount));

	let learnedKeyword: string | null = null;
	let keyword = before.keyword;
	const newCat = clean.categoryId;
	if (newCat && newCat !== before.categoryId) {
		const target = await categoriesRepo.get(newCat);
		if (target && !target.isFallback) {
			const rules = await categoriesRepo.toRules();
			const plan = planKeywordLearning(clean.description ?? before.description, rules, newCat);
			if (plan) {
				for (const from of plan.moveFrom) await categoriesRepo.removeKeyword(from, plan.keyword);
				await categoriesRepo.addKeyword(newCat, plan.keyword);
				learnedKeyword = plan.keyword;
				keyword = plan.keyword;
			}
		}
	}

	const transaction = await transactionsRepo.update(id, { ...clean, keyword });
	return { transaction, learnedKeyword };
}

export type NotePatch = Partial<Pick<Note, 'text' | 'tags' | 'kind' | 'done'>>;

export async function updateNote(id: string, patch: NotePatch): Promise<Note | undefined> {
	if (patch.done !== undefined) {
		const { done, ...rest } = patch;
		await notesRepo.setDone(id, done);
		if (Object.keys(rest).length === 0) return notesRepo.get(id);
		return notesRepo.update(id, rest);
	}
	return notesRepo.update(id, patch);
}

export async function toggleTodo(id: string): Promise<Note | undefined> {
	const n = await notesRepo.get(id);
	if (!n) return undefined;
	return notesRepo.setDone(id, !n.done);
}

export async function deleteEntry(ref: EntryRef): Promise<boolean> {
	return ref.table === 'transactions' ? transactionsRepo.softDelete(ref.id) : notesRepo.softDelete(ref.id);
}

export async function restoreEntry(ref: EntryRef): Promise<boolean> {
	return ref.table === 'transactions' ? transactionsRepo.restore(ref.id) : notesRepo.restore(ref.id);
}

/** Entri aktif yang paling akhir dibuat (untuk "hapus terakhir"). */
export async function lastEntry(): Promise<{ ref: EntryRef; label: string } | null> {
	const [txs, notes] = await Promise.all([transactionsRepo.list(), notesRepo.list()]);
	const lastTx = txs.reduce<Transaction | null>((a, b) => (!a || b.createdAt >= a.createdAt ? b : a), null);
	const lastNote = notes.reduce<Note | null>((a, b) => (!a || b.createdAt >= a.createdAt ? b : a), null);
	if (!lastTx && !lastNote) return null;
	if (lastTx && (!lastNote || lastTx.createdAt >= lastNote.createdAt))
		return { ref: { table: 'transactions', id: lastTx.id }, label: lastTx.description };
	return { ref: { table: 'notes', id: lastNote!.id }, label: lastNote!.text };
}

/** Tambah note/to-do langsung (dari tab Notes). Tag "#kata" diambil dari teks. */
export async function createNote(input: string, kind: 'note' | 'todo', now = new Date()): Promise<Note | null> {
	const raw = input.trim();
	if (!raw) return null;
	const tags = extractTags(raw);
	const text = cleanup(removeTags(raw)) || raw;
	return notesRepo.create({ kind, text, tags, done: false, doneAt: null, date: toISODate(now), rawInput: raw });
}
