/** Backup / restore seluruh data sebagai JSON. */
import { getDb, SYNC_TABLES, type TableName } from './schema';
import {
	budgetsRepo,
	categoriesRepo,
	chatRepo,
	notesRepo,
	settingsRepo,
	SETTING_KEYS,
	transactionsRepo
} from './repositories';
import { now } from './base-repo';
import type { BaseRepository } from './base-repo';
import type { SyncFields } from './types';

export const BACKUP_APP = 'chatnote';
export const BACKUP_VERSION = 1;

export interface BackupFile {
	app: typeof BACKUP_APP;
	version: number;
	exportedAt: number;
	data: Record<TableName, SyncFields[]>;
}

const REPOS: Record<TableName, BaseRepository<any>> = {
	transactions: transactionsRepo,
	notes: notesRepo,
	categories: categoriesRepo,
	budgets: budgetsRepo,
	settings: settingsRepo,
	chatMessages: chatRepo
};

/** Kunci pengaturan lokal yang tidak ikut di-restore (khusus perangkat ini). */
const LOCAL_SETTING_KEYS: string[] = [SETTING_KEYS.lastBackupAt, SETTING_KEYS.backupReminderDismissedAt];

export async function exportBackup(): Promise<BackupFile> {
	const data = {} as Record<TableName, SyncFields[]>;
	for (const t of SYNC_TABLES) data[t] = await REPOS[t].dump();
	return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now(), data };
}

/** Tandai backup sudah dilakukan (untuk banner pengingat). */
export async function markBackedUp(at = now()): Promise<void> {
	await settingsRepo.setValue(SETTING_KEYS.lastBackupAt, at);
}

export class BackupError extends Error {}

function isRecord(x: unknown): x is SyncFields {
	if (!x || typeof x !== 'object') return false;
	const r = x as Record<string, unknown>;
	return (
		typeof r.id === 'string' &&
		typeof r.createdAt === 'number' &&
		typeof r.updatedAt === 'number' &&
		(r.deletedAt === null || typeof r.deletedAt === 'number')
	);
}

export function parseBackup(json: string | unknown): BackupFile {
	let obj: unknown = json;
	if (typeof json === 'string') {
		try {
			obj = JSON.parse(json);
		} catch {
			throw new BackupError('File bukan JSON yang valid.');
		}
	}
	const b = obj as Partial<BackupFile>;
	if (!b || b.app !== BACKUP_APP || typeof b.version !== 'number' || !b.data || typeof b.data !== 'object')
		throw new BackupError('File ini bukan backup Chatnote.');
	if (b.version > BACKUP_VERSION) throw new BackupError('Backup dibuat oleh versi aplikasi yang lebih baru.');
	for (const t of SYNC_TABLES) {
		const rows = (b.data as Record<string, unknown>)[t] ?? [];
		if (!Array.isArray(rows) || !rows.every(isRecord)) throw new BackupError(`Data "${t}" di backup rusak.`);
	}
	return b as BackupFile;
}

export interface RestoreResult {
	applied: number;
	total: number;
}

/**
 * Pulihkan backup.
 * - 'merge' (default): gabungkan, record yang lebih baru (updatedAt) menang.
 * - 'replace': hapus semua data lalu ganti dengan isi backup.
 */
export async function restoreBackup(input: string | unknown, mode: 'merge' | 'replace' = 'merge'): Promise<RestoreResult> {
	const backup = parseBackup(input);
	const db = getDb();
	let applied = 0;
	let total = 0;
	await db.transaction('rw', SYNC_TABLES.map((t) => db.table(t)), async () => {
		for (const t of SYNC_TABLES) {
			let rows = backup.data[t] ?? [];
			if (t === 'settings') rows = rows.filter((r) => !LOCAL_SETTING_KEYS.includes((r as { key?: string }).key ?? ''));
			total += rows.length;
			if (mode === 'replace') {
				if (t === 'settings') {
					const keep = (await db.settings.toArray()).filter((s) => LOCAL_SETTING_KEYS.includes(s.key));
					await db.settings.clear();
					await db.settings.bulkPut(keep);
				} else {
					await db.table(t).clear();
				}
			}
			applied += await REPOS[t].merge(rows);
		}
	});
	return { applied, total };
}
