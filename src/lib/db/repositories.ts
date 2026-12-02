/** Repository per tabel. UI hanya boleh mengakses data lewat modul ini. */
import { normalize } from '../parser/text';
import { BaseRepository, now } from './base-repo';
import type { Budget, Category, ChatMessage, NewRecord, Note, Setting, Transaction } from './types';
import type { CategoryRule } from '../parser/types';

const byDateDesc = (a: Transaction, b: Transaction) =>
	a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1;

class TransactionRepository extends BaseRepository<Transaction> {
	constructor() {
		super((db) => db.transactions);
	}

	/** Transaksi aktif dalam rentang tanggal (inklusif), terbaru dulu. */
	async listBetween(from: string, to: string): Promise<Transaction[]> {
		const rows = await this.table.where('date').between(from, to, true, true).toArray();
		return rows.filter((r) => r.deletedAt === null).sort(byDateDesc);
	}

	async listAll(): Promise<Transaction[]> {
		return (await this.list()).sort(byDateDesc);
	}

	async listByCategory(categoryId: string): Promise<Transaction[]> {
		const rows = await this.table.where('categoryId').equals(categoryId).toArray();
		return rows.filter((r) => r.deletedAt === null);
	}
}

class NoteRepository extends BaseRepository<Note> {
	constructor() {
		super((db) => db.notes);
	}

	async listAll(): Promise<Note[]> {
		return (await this.list()).sort((a, b) => b.createdAt - a.createdAt);
	}

	async setDone(id: string, done: boolean): Promise<Note | undefined> {
		return this.update(id, { done, doneAt: done ? now() : null });
	}

	/** Pencarian full-text sederhana (semua kata harus ada) + filter tag. */
	async search(query: string, tag?: string | null): Promise<Note[]> {
		const terms = normalize(query).split(' ').filter(Boolean);
		return (await this.listAll()).filter((n) => {
			if (tag && !n.tags.includes(tag)) return false;
			if (terms.length === 0) return true;
			const hay = normalize(`${n.text} ${n.tags.join(' ')}`);
			return terms.every((t) => hay.includes(t));
		});
	}
}

class CategoryRepository extends BaseRepository<Category> {
	constructor() {
		super((db) => db.categories);
	}

	async listOrdered(): Promise<Category[]> {
		return (await this.list()).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
	}

	async toRules(): Promise<CategoryRule[]> {
		return (await this.listOrdered()).map(toRule);
	}

	async addKeyword(categoryId: string, keyword: string): Promise<Category | undefined> {
		const kw = normalize(keyword);
		const cat = await this.get(categoryId);
		if (!cat || !kw) return cat;
		if (cat.keywords.some((k) => normalize(k) === kw)) return cat;
		return this.update(categoryId, { keywords: [...cat.keywords, kw] });
	}

	async removeKeyword(categoryId: string, keyword: string): Promise<Category | undefined> {
		const kw = normalize(keyword);
		const cat = await this.get(categoryId);
		if (!cat) return undefined;
		return this.update(categoryId, { keywords: cat.keywords.filter((k) => normalize(k) !== kw) });
	}

	/** Pindahkan kata kunci ke kategori tujuan (dibuang dari kategori lain). */
	async moveKeyword(keyword: string, toCategoryId: string): Promise<void> {
		const kw = normalize(keyword);
		if (!kw) return;
		for (const cat of await this.list()) {
			if (cat.id !== toCategoryId && cat.keywords.some((k) => normalize(k) === kw)) {
				await this.removeKeyword(cat.id, kw);
			}
		}
		await this.addKeyword(toCategoryId, kw);
	}

	async fallback(): Promise<Category | undefined> {
		const all = await this.list();
		return all.find((c) => c.isFallback) ?? all.find((c) => c.name.toLowerCase() === 'lainnya');
	}
}

export function toRule(c: Category): CategoryRule {
	return { id: c.id, name: c.name, type: c.type, keywords: c.keywords, isFallback: c.isFallback };
}

class BudgetRepository extends BaseRepository<Budget> {
	constructor() {
		super((db) => db.budgets);
	}

	async forCategory(categoryId: string): Promise<Budget | undefined> {
		const rows = await this.table.where('categoryId').equals(categoryId).toArray();
		return rows.find((r) => r.deletedAt === null);
	}

	/** Set budget bulanan; amount <= 0 menghapus budget. */
	async setBudget(categoryId: string, amount: number): Promise<Budget | null> {
		const existing = await this.forCategory(categoryId);
		const value = Math.round(amount);
		if (value <= 0) {
			if (existing) await this.softDelete(existing.id);
			return null;
		}
		if (existing) return (await this.update(existing.id, { amount: value })) ?? null;
		return this.create({ categoryId, amount: value });
	}
}

class SettingRepository extends BaseRepository<Setting> {
	constructor() {
		super((db) => db.settings);
	}

	private async find(key: string): Promise<Setting | undefined> {
		return this.table.where('key').equals(key).first();
	}

	async getValue<V>(key: string, fallback: V): Promise<V> {
		const s = await this.find(key);
		return s && s.deletedAt === null ? (s.value as V) : fallback;
	}

	async setValue<V>(key: string, value: V): Promise<void> {
		const s = await this.find(key);
		if (s) await this.table.put({ ...s, value, deletedAt: null, updatedAt: now() });
		else await this.create({ key, value });
	}
}

class ChatRepository extends BaseRepository<ChatMessage> {
	private lastCreatedAt = 0;

	constructor() {
		super((db) => db.chatMessages);
	}

	/**
	 * createdAt dibuat selalu naik supaya urutan pesan stabil walau pesan user
	 * dan balasan bot tercipta di milidetik yang sama.
	 */
	override async create(data: NewRecord<ChatMessage>): Promise<ChatMessage> {
		const last = await this.table.orderBy('createdAt').last();
		const floor = Math.max(this.lastCreatedAt, last?.createdAt ?? 0) + 1;
		const record = this.build(data);
		if (record.createdAt < floor) record.createdAt = record.updatedAt = floor;
		this.lastCreatedAt = record.createdAt;
		await this.table.add(record);
		return record;
	}

	/** Pesan terakhir (urut lama → baru). */
	async recent(limit = 200): Promise<ChatMessage[]> {
		const rows = await this.table.orderBy('createdAt').reverse().filter((m) => m.deletedAt === null).limit(limit).toArray();
		return rows.reverse();
	}

	async clear(): Promise<void> {
		const t = now();
		const rows = await this.list();
		await this.table.bulkPut(rows.map((r) => ({ ...r, deletedAt: t, updatedAt: t })));
	}
}

export const transactionsRepo = new TransactionRepository();
export const notesRepo = new NoteRepository();
export const categoriesRepo = new CategoryRepository();
export const budgetsRepo = new BudgetRepository();
export const settingsRepo = new SettingRepository();
export const chatRepo = new ChatRepository();

export const SETTING_KEYS = {
	lastBackupAt: 'lastBackupAt',
	backupReminderDismissedAt: 'backupReminderDismissedAt',
	theme: 'theme'
} as const;
