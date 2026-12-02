import { describe, expect, it } from 'vitest';
import { transactionsToCSV } from './csv';
import { CATS, tx } from './fixtures';

describe('transactionsToCSV', () => {
	it('header, urut tanggal, nominal bertanda, escape', () => {
		const a = { ...tx('2026-12-02', 25000, 'Makan', 'expense', 'makan "enak", pedas'), tags: ['kantor'] };
		const b = tx('2026-12-01', 5000000, 'Gaji', 'income', 'gaji');
		const csv = transactionsToCSV([a, b], CATS);
		expect(csv.startsWith('﻿')).toBe(true);
		const lines = csv.slice(1).trim().split('\r\n');
		expect(lines).toEqual([
			'Tanggal,Jenis,Kategori,Deskripsi,Nominal,Tag',
			'2026-12-01,Masuk,Gaji,gaji,5000000,',
			'2026-12-02,Keluar,Makan,"makan ""enak"", pedas",-25000,#kantor'
		]);
	});
});
