/**
 * Store data reaktif bersama untuk UI. Dibangun di atas repository
 * (bukan Dexie langsung), sehingga sumber data bisa diganti/sinkron nanti.
 */
import { derived } from 'svelte/store';
import { budgetsRepo, categoriesRepo, chatRepo, live, notesRepo, transactionsRepo } from '$lib/db';
import type { Category } from '$lib/db';

export const categories = live(() => categoriesRepo.listOrdered(), []);
export const transactions = live(() => transactionsRepo.listAll(), []);
export const notes = live(() => notesRepo.listAll(), []);
export const budgets = live(() => budgetsRepo.list(), []);
export const chatMessages = live(() => chatRepo.recent(300), []);

export const categoryById = derived(categories, ($c) => new Map<string, Category>($c.map((c) => [c.id, c])));
