/**
 * Inti alur chat: teks user → parser → simpan entri / jawab pertanyaan →
 * balasan bot. UI cukup memanggil `sendMessage`.
 */
import { createDefaultParser, type InputMode, type ParseResult, type Parser } from '../parser';
import {
	budgetsRepo,
	categoriesRepo,
	chatRepo,
	notesRepo,
	transactionsRepo
} from '../db/repositories';
import type { ChatMessage, EntryRef } from '../db/types';
import { answerQuery } from './answers';
import { deleteEntry, lastEntry } from './entries';
import { formatRupiah } from '../utils/format';

let parser: Parser = createDefaultParser();

/** Ganti parser (mis. menambah parser AI di masa depan, atau untuk test). */
export function setParser(p: Parser): void {
	parser = p;
}

export interface SendOptions {
	mode?: InputMode;
	now?: Date;
}

export interface SendResult {
	result: ParseResult | null;
	user: ChatMessage | null;
	bot: ChatMessage | null;
}

async function bot(text: string, variant: ChatMessage['variant'], ref: EntryRef | null = null): Promise<ChatMessage> {
	return chatRepo.create({ role: 'bot', text, ref, variant });
}

export async function sendMessage(input: string, opts: SendOptions = {}): Promise<SendResult> {
	const text = input.trim();
	if (!text) return { result: null, user: null, bot: null };
	const now = opts.now ?? new Date();
	const mode = opts.mode ?? 'auto';

	const user = await chatRepo.create({ role: 'user', text, ref: null, variant: null });
	const categories = await categoriesRepo.toRules();
	const result = await parser.parse(text, { now, mode, categories });

	if (!result) return { result, user, bot: await bot('Maaf, aku belum paham. Coba "makan 25rb" atau "/note ...".', 'error') };

	switch (result.kind) {
		case 'transaction': {
			const tx = await transactionsRepo.create({
				amount: result.amount,
				type: result.type,
				date: result.date,
				categoryId: result.categoryId,
				description: result.description,
				tags: result.tags,
				keyword: result.matchedKeyword,
				rawInput: text
			});
			const verb = tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran';
			const msg = `${verb} ${formatRupiah(tx.amount)} dicatat di ${result.categoryName}.`;
			return { result, user, bot: await bot(msg, 'entry', { table: 'transactions', id: tx.id }) };
		}
		case 'note':
		case 'todo': {
			const note = await notesRepo.create({
				kind: result.kind,
				text: result.text,
				tags: result.tags,
				done: false,
				doneAt: null,
				date: result.date,
				rawInput: text
			});
			const msg = result.kind === 'todo' ? 'To-do ditambahkan.' : 'Note disimpan.';
			return { result, user, bot: await bot(msg, 'entry', { table: 'notes', id: note.id }) };
		}
		case 'query': {
			const [transactions, cats, budgets] = await Promise.all([
				transactionsRepo.list(),
				categoriesRepo.listOrdered(),
				budgetsRepo.list()
			]);
			const answer = answerQuery(result.query, { transactions, categories: cats, budgets, now });
			return { result, user, bot: await bot(answer, 'answer') };
		}
		case 'command': {
			const last = await lastEntry();
			if (!last) return { result, user, bot: await bot('Tidak ada entri untuk dihapus.', 'info') };
			await deleteEntry(last.ref);
			return { result, user, bot: await bot(`Entri terakhir dihapus: "${last.label}".`, 'info') };
		}
		case 'error':
			return { result, user, bot: await bot(result.message, 'error') };
	}
}

export async function clearChat(): Promise<void> {
	await chatRepo.clear();
}
