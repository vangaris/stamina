export type TokenTree = { [key: string]: unknown };

export interface TokenSources {
  /** Tier 1: raw values. The only file a brand theme replaces. */
  primitive: TokenTree;
  /** Tier 2 without colour: type, spacing, radius, rules, motion. */
  base: TokenTree;
  /** Tier 2 colour roles. The app is light only. */
  colors: TokenTree;
}

export interface Token {
  path: string[];
  type: string | undefined;
  value: unknown;
}
