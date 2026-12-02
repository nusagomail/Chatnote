import { getDb } from './schema';
import { categoriesRepo } from './repositories';
import { DEFAULT_CATEGORIES } from './seed-data';

/** Isi kategori default bila tabel kategori masih kosong (sekali saja). */
export async function ensureSeeded(): Promise<boolean> {
	const db = getDb();
	return db.transaction('rw', db.categories, async () => {
		if ((await db.categories.count()) > 0) return false;
		const records = DEFAULT_CATEGORIES.map((c, i) =>
			categoriesRepo.build({
				name: c.name,
				type: c.type,
				icon: c.icon,
				color: c.color,
				keywords: [...c.keywords],
				isFallback: Boolean(c.isFallback),
				order: i
			})
		);
		await db.categories.bulkAdd(records);
		return true;
	});
}
