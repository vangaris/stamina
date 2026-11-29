import base from './semantic.base.tokens.json' with { type: 'json' };
import colors from './semantic.colors.tokens.json' with { type: 'json' };
import primitive from './primitive.tokens.json' with { type: 'json' };
import type { TokenSources } from './types.ts';

export const sources: TokenSources = { primitive, base, colors };
