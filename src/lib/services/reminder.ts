/** Logika banner pengingat backup (murni). */
export const BACKUP_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;
export const SNOOZE_MS = 24 * 60 * 60 * 1000;

export interface ReminderInput {
	now: number;
	lastBackupAt: number | null;
	dismissedAt: number | null;
	/** Waktu data pertama dibuat (null = belum ada data). */
	firstDataAt: number | null;
}

/**
 * Tampilkan pengingat bila sudah ≥ 7 hari sejak backup terakhir (atau sejak
 * data pertama bila belum pernah backup), kecuali baru ditutup < 24 jam lalu.
 */
export function shouldRemindBackup({ now, lastBackupAt, dismissedAt, firstDataAt }: ReminderInput): boolean {
	if (firstDataAt === null) return false;
	const since = lastBackupAt ?? firstDataAt;
	if (now - since < BACKUP_INTERVAL_MS) return false;
	if (dismissedAt !== null && now - dismissedAt < SNOOZE_MS) return false;
	return true;
}

export function daysSince(ts: number | null, now: number): number | null {
	return ts === null ? null : Math.floor((now - ts) / (24 * 60 * 60 * 1000));
}
