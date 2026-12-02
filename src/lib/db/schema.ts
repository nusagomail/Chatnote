import Dexie, { type Table } from 'dexie';
import type { Budget, Category, ChatMessage, Note, Setting, Transaction } from './types';

export class ChatnoteDB extends Dexie {
	transactions!: Table<Transaction, string>;
	notes!: Table<Note, string>;
	categories!: Table<Category, string>;
	budgets!: Table<Budget, string>;
	settings!: Table<Setting, string>;
	chatMessages!: Table<ChatMessage, string>;

	constructor(name = 'chatnote') {
		super(name);
		this.version(1).stores({
			transactions: 'id, date, categoryId, type, createdAt, updatedAt, *tags',
			notes: 'id, kind, done, createdAt, updatedAt, *tags',
			categories: 'id, name, order, updatedAt',
			budgets: 'id, categoryId, updatedAt',
			settings: 'id, &key, updatedAt',
			chatMessages: 'id, createdAt, updatedAt'
		});
	}
}

export type TableName = 'transactions' | 'notes' | 'categories' | 'budgets' | 'settings' | 'chatMessages';
export const SYNC_TABLES: TableName[] = ['transactions', 'notes', 'categories', 'budgets', 'settings', 'chatMessages'];

let instance: ChatnoteDB | null = null;

/** Instance database aplikasi (lazy). */
export function getDb(): ChatnoteDB {
	if (!instance) instance = new ChatnoteDB();
	return instance;
}

/** Ganti instance (dipakai test). */
export function setDb(db: ChatnoteDB | null): void {
	instance = db;
}
