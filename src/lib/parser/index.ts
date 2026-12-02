export * from './types';
export { RuleParser } from './rule-parser';
export { ParserChain } from './chain';
export { extractAmount, findAmounts, parseNumber } from './amount';
export { extractDate } from './date';
export { extractTags } from './tags';
export { detectDirection, INCOME_KEYWORDS } from './direction';
export { matchCategory, findCategoryByTerm, findFallbackCategory, extractKeyword, significantWords } from './category';
export { planKeywordLearning, type LearnPlan } from './learn';
export { detectQuery, detectUndo, detectPrefix } from './intent';
export { toISODate, fromISODate, addDays } from './dates';

import { RuleParser } from './rule-parser';
import { ParserChain } from './chain';

/** Parser default aplikasi. Tambahkan parser AI di sini nanti. */
export function createDefaultParser(): ParserChain {
	return new ParserChain([new RuleParser()]);
}
