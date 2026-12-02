/**
 * Query reaktif untuk UI. Mengembalikan objek yang memenuhi kontrak store
 * Svelte (punya `subscribe`), sehingga komponen cukup memakai `$store`
 * tanpa menyentuh Dexie.
 */
import { liveQuery } from 'dexie';
import type { Readable } from 'svelte/store';

export function live<T>(query: () => Promise<T>, initial: T): Readable<T> {
	const observable = liveQuery(query);
	return {
		subscribe(run) {
			run(initial);
			const sub = observable.subscribe({
				next: (v) => run(v),
				error: (e) => console.error('liveQuery error', e)
			});
			return () => sub.unsubscribe();
		}
	};
}
