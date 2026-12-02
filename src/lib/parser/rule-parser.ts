/** Parser berbasis aturan (offline, deterministik). */
import type { NoteResult, ParseContext, ParseResult, Parser, TransactionResult } from './types';
import { extractAmount, removeAmount } from './amount';
import { extractDate } from './date';
import { extractTags, removeTags } from './tags';
import { detectDirection } from './direction';
import { findFallbackCategory, matchCategory } from './category';
import { detectPrefix, detectQuery, detectUndo, type ForcedMode } from './intent';
import { cleanup } from './text';
import { toISODate } from './dates';

const SOURCE = 'rule';

function noteResult(kind: 'note' | 'todo', text: string, ctx: ParseContext, confidence: number): ParseResult {
	const tags = extractTags(text);
	const stripped = cleanup(removeTags(text));
	const result: NoteResult = {
		kind,
		text: stripped || cleanup(text),
		tags,
		date: toISODate(ctx.now),
		confidence,
		source: SOURCE
	};
	if (!result.text) return { kind: 'error', message: 'Teksnya kosong.', confidence: 1, source: SOURCE };
	return result;
}

function parseTransaction(text: string, ctx: ParseContext): TransactionResult | null {
	const tags = extractTags(text);
	const direction = detectDirection(removeTags(text));
	const dateMatch = extractDate(direction.rest, ctx.now);
	const amount = extractAmount(dateMatch.rest);
	if (!amount) return null;

	const descRaw = removeAmount(dateMatch.rest, amount).replace(/\brp\.?(?=\s|$)/gi, ' ');
	const description = cleanup(descRaw);

	let type = direction.type;
	let match = matchCategory(description, ctx.categories);
	if (direction.reason === 'default' && match?.category.type === 'income') {
		// Kata kunci kategori pemasukan (mis. "freelance" di Gaji) membalik arah.
		type = 'income';
	} else if (match && match.category.type !== 'both' && match.category.type !== type) {
		match = matchCategory(description, ctx.categories, type);
	}

	const fallback = findFallbackCategory(ctx.categories);
	const category = match?.category ?? fallback;

	return {
		kind: 'transaction',
		amount: amount.value,
		type,
		date: dateMatch.date,
		categoryId: category?.id ?? null,
		categoryName: category?.name ?? 'Lainnya',
		matchedKeyword: match?.keyword ?? null,
		description: description || category?.name || 'Transaksi',
		tags,
		confidence: match ? 0.9 : 0.6,
		source: SOURCE
	};
}

export class RuleParser implements Parser {
	readonly name = SOURCE;

	parse(input: string, ctx: ParseContext): ParseResult | null {
		const raw = input.trim();
		if (!raw) return null;

		let text = raw;
		let forced: ForcedMode | null = ctx.mode === 'auto' ? null : ctx.mode;

		const prefix = detectPrefix(text);
		if (prefix) {
			forced = prefix.mode;
			text = prefix.rest;
		}

		if (!forced) {
			if (detectUndo(text)) return { kind: 'command', command: 'undo', confidence: 1, source: SOURCE };
			const query = detectQuery(text, ctx.categories);
			if (query) return { kind: 'query', query, confidence: 0.95, source: SOURCE };
		}

		if (forced === 'note' || forced === 'todo') return noteResult(forced, text, ctx, 1);

		const tx = parseTransaction(text, ctx);
		if (tx) return forced === 'money' ? { ...tx, confidence: Math.max(tx.confidence, 0.8) } : tx;

		if (forced === 'money')
			return {
				kind: 'error',
				message: 'Nominal tidak ditemukan. Contoh: "makan siang 25rb".',
				confidence: 1,
				source: SOURCE
			};

		// Tanpa nominal → note.
		return noteResult('note', text, ctx, 0.7);
	}
}
