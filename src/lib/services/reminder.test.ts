import { describe, expect, it } from 'vitest';
import { BACKUP_INTERVAL_MS, shouldRemindBackup, SNOOZE_MS } from './reminder';

const DAY = 24 * 60 * 60 * 1000;
const NOW = 100 * DAY;

describe('shouldRemindBackup', () => {
	it('tidak ada data → tidak mengingatkan', () => {
		expect(shouldRemindBackup({ now: NOW, lastBackupAt: null, dismissedAt: null, firstDataAt: null })).toBe(false);
	});
	it('belum pernah backup & data sudah ≥ 7 hari', () => {
		expect(shouldRemindBackup({ now: NOW, lastBackupAt: null, dismissedAt: null, firstDataAt: NOW - BACKUP_INTERVAL_MS })).toBe(true);
	});
	it('belum pernah backup tapi data masih baru', () => {
		expect(shouldRemindBackup({ now: NOW, lastBackupAt: null, dismissedAt: null, firstDataAt: NOW - 2 * DAY })).toBe(false);
	});
	it('backup terakhir < 7 hari', () => {
		expect(shouldRemindBackup({ now: NOW, lastBackupAt: NOW - 6 * DAY, dismissedAt: null, firstDataAt: 0 })).toBe(false);
	});
	it('backup terakhir ≥ 7 hari', () => {
		expect(shouldRemindBackup({ now: NOW, lastBackupAt: NOW - 8 * DAY, dismissedAt: null, firstDataAt: 0 })).toBe(true);
	});
	it('ditutup < 24 jam lalu → disembunyikan sementara', () => {
		expect(shouldRemindBackup({ now: NOW, lastBackupAt: null, dismissedAt: NOW - SNOOZE_MS + 1, firstDataAt: 0 })).toBe(false);
		expect(shouldRemindBackup({ now: NOW, lastBackupAt: null, dismissedAt: NOW - SNOOZE_MS, firstDataAt: 0 })).toBe(true);
	});
});
