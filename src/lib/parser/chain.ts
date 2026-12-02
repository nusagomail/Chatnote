/**
 * Rangkaian parser: coba satu per satu sampai ada hasil yang cukup yakin.
 * Saat ini hanya RuleParser; parser AI cukup ditambahkan di belakangnya
 * sebagai fallback, tanpa mengubah pemanggil.
 */
import type { ParseContext, ParseResult, Parser } from './types';

export interface ParserChainOptions {
	/** Hasil dengan confidence di bawah ini akan dicoba diperbaiki oleh parser berikutnya. */
	minConfidence?: number;
}

export class ParserChain implements Parser {
	readonly name = 'chain';
	private readonly minConfidence: number;

	constructor(
		private readonly parsers: Parser[],
		options: ParserChainOptions = {}
	) {
		this.minConfidence = options.minConfidence ?? 0.75;
	}

	async parse(input: string, ctx: ParseContext): Promise<ParseResult | null> {
		let best: ParseResult | null = null;
		for (const parser of this.parsers) {
			let result: ParseResult | null = null;
			try {
				result = await parser.parse(input, ctx);
			} catch {
				// Parser opsional (mis. AI offline) tidak boleh menggagalkan pencatatan.
				continue;
			}
			if (!result) continue;
			if (!best || result.confidence > best.confidence) best = result;
			if (best.confidence >= this.minConfidence) break;
		}
		return best;
	}
}
