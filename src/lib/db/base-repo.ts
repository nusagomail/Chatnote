/**
 * Repository generik. Semua tulis/baca lewat sini sehingga lapisan sync
 * cukup dipasang di satu tempat (mis. antrean perubahan berdasarkan updatedAt).
 */
import type { Table } from 'dexie';
import { getDb, type ChatnoteDB } from './schema';
import type { NewRecord, SyncFields } from './types';
import { uuid } from './uuid';

export type Clock = () => number;
let clock: Clock = () => Date.now();

/** Ganti sumber waktu (dipakai test). */
export function setClock(fn: Clock | null): void {
	clock = fn ?? (() => Date.now());
}
export function now(): number {
	return clock();
}

export const isActive = <T extends SyncFields>(r: T | undefined): r is T => !!r && r.deletedAt === null;

export class BaseRepository<T extends SyncFields> {
	constructor(private readonly pick: (db: ChatnoteDB) => Table<T, string>) {}

	protected get table(): Table<T, string> {
		return this.pick(getDb());
	}

	/** Bangun record lengkap tanpa menyimpan. */
	build(data: NewRecord<T>): T {
		const t = now();
		return { ...data, id: data.id ?? uuid(), createdAt: t, updatedAt: t, deletedAt: null } as unknown as T;
	}

	async create(data: NewRecord<T>): Promise<T> {
		const record = this.build(data);
		await this.table.add(record);
		return record;
	}

	async get(id: string, opts: { includeDeleted?: boolean } = {}): Promise<T | undefined> {
		const r = await this.table.get(id);
		if (!r) return undefined;
		return opts.includeDeleted || r.deletedAt === null ? r : undefined;
	}

	/** Semua record aktif (tanpa yang dihapus). */
	async list(): Promise<T[]> {
		return (await this.table.toArray()).filter((r) => r.deletedAt === null);
	}

	async update(id: string, patch: Partial<Omit<T, keyof SyncFields>>): Promise<T | undefined> {
		const existing = await this.table.get(id);
		if (!existing) return undefined;
		const updated = { ...existing, ...patch, updatedAt: now() } as T;
		await this.table.put(updated);
		return updated;
	}

	async softDelete(id: string): Promise<boolean> {
		const existing = await this.table.get(id);
		if (!existing || existing.deletedAt !== null) return false;
		const t = now();
		await this.table.put({ ...existing, deletedAt: t, updatedAt: t });
		return true;
	}

	async restore(id: string): Promise<boolean> {
		const existing = await this.table.get(id);
		if (!existing || existing.deletedAt === null) return false;
		await this.table.put({ ...existing, deletedAt: null, updatedAt: now() });
		return true;
	}

	/** Semua perubahan (termasuk yang dihapus) setelah `since` — untuk sync nanti. */
	async changesSince(since: number): Promise<T[]> {
		return this.table.where('updatedAt').above(since).toArray();
	}

	/**
	 * Gabungkan record dari luar (restore backup / sync) dengan aturan
	 * last-write-wins berdasarkan updatedAt. Mengembalikan jumlah yang diterapkan.
	 */
	async merge(records: T[]): Promise<number> {
		if (records.length === 0) return 0;
		const existing = await this.table.bulkGet(records.map((r) => r.id));
		const toPut = records.filter((r, i) => !existing[i] || existing[i]!.updatedAt < r.updatedAt);
		await this.table.bulkPut(toPut);
		return toPut.length;
	}

	/** Semua record mentah termasuk yang dihapus (untuk backup). */
	async dump(): Promise<T[]> {
		return this.table.toArray();
	}
}
