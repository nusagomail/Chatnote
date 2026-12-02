import { describe, expect, it, vi } from 'vitest';
import { ParserChain } from './chain';
import { RuleParser } from './rule-parser';
import type { ParseContext, ParseResult, Parser } from './types';
import { ctx } from './test-fixtures';
import { createDefaultParser } from './index';

function fakeAi(result: ParseResult | null, fail = false): Parser & { calls: number } {
	return {
		name: 'ai',
		calls: 0,
		async parse(_input: string, _ctx: ParseContext) {
			this.calls++;
			if (fail) throw new Error('offline');
			return result;
		}
	};
}

const aiTx: ParseResult = {
	kind: 'transaction',
	amount: 50000,
	type: 'expense',
	date: '2026-12-02',
	categoryId: 'cat-hiburan',
	categoryName: 'Hiburan',
	matchedKeyword: null,
	description: 'sumbangan',
	tags: [],
	confidence: 0.95,
	source: 'ai'
};

describe('ParserChain', () => {
	it('berhenti di parser pertama yang cukup yakin', async () => {
		const ai = fakeAi(aiTx);
		const chain = new ParserChain([new RuleParser(), ai]);
		const r = await chain.parse('makan 20rb', ctx());
		expect(r).toMatchObject({ source: 'rule', categoryName: 'Makan' });
		expect(ai.calls).toBe(0);
	});

	it('memakai parser berikutnya bila hasil kurang yakin', async () => {
		const ai = fakeAi(aiTx);
		const chain = new ParserChain([new RuleParser(), ai]);
		const r = await chain.parse('sumbangan 50rb', ctx());
		expect(ai.calls).toBe(1);
		expect(r).toMatchObject({ source: 'ai', categoryName: 'Hiburan' });
	});

	it('tetap memakai hasil terbaik bila parser fallback lebih buruk', async () => {
		const ai = fakeAi({ ...aiTx, confidence: 0.3 });
		const chain = new ParserChain([new RuleParser(), ai]);
		expect(await chain.parse('sumbangan 50rb', ctx())).toMatchObject({ source: 'rule' });
	});

	it('parser fallback yang gagal (offline) diabaikan', async () => {
		const chain = new ParserChain([new RuleParser(), fakeAi(null, true)]);
		expect(await chain.parse('sumbangan 50rb', ctx())).toMatchObject({ source: 'rule', categoryName: 'Lainnya' });
	});

	it('mendukung parser sinkron', async () => {
		const sync: Parser = { name: 's', parse: vi.fn(() => null) };
		const chain = new ParserChain([sync, new RuleParser()]);
		expect(await chain.parse('makan 20rb', ctx())).toMatchObject({ kind: 'transaction' });
	});

	it('null bila tidak ada hasil', async () => {
		expect(await new ParserChain([]).parse('x', ctx())).toBeNull();
	});

	it('createDefaultParser bekerja', async () => {
		expect(await createDefaultParser().parse('bensin 20rb', ctx())).toMatchObject({ categoryName: 'Transportasi' });
	});
});
