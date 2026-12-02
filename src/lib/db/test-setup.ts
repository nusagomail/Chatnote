import 'fake-indexeddb/auto';
import { afterEach, beforeEach } from 'vitest';
import { ChatnoteDB, setDb } from './schema';
import { setClock } from './base-repo';

let counter = 0;
let db: ChatnoteDB;
let t = 1_000;

/** Pasang DB baru yang terisolasi + jam palsu untuk setiap test. */
export function useTestDb(): { tick: (ms?: number) => number; db: () => ChatnoteDB } {
	beforeEach(() => {
		db = new ChatnoteDB(`test-${++counter}-${Math.random()}`);
		setDb(db);
		t = 1_000;
		setClock(() => t);
	});
	afterEach(async () => {
		setClock(null);
		setDb(null);
		await db.delete();
	});
	return {
		tick: (ms = 1) => (t += ms),
		db: () => db
	};
}
