/** The `stackledger/` annotations of a product (`System`) and a family (`Domain`), and the references
 * between components, products and families (catalogue spec: Product annotations, Product and family
 * references). Pure functions, no I/O: `stackledger validate` and the site's products join read values the
 * same way.
 */
import { reference } from './identity.js';
import { PROCESSES_KEY } from './discovery/annotations.js';

export const CHANNEL_KEY = 'stackledger/channel';
export const SPDX_KEY = 'stackledger/spdx';
export const MARKETPLACE_KEY = 'stackledger/marketplace';
export const MAP_KEY = 'stackledger/map';
/** The `stackledger/` keys each kind may carry. */
export const SYSTEM_KEYS: readonly string[] = [CHANNEL_KEY, SPDX_KEY, MARKETPLACE_KEY, PROCESSES_KEY];
export const DOMAIN_KEYS: readonly string[] = [MAP_KEY];
/** Most channels one product may list. */
export const MAX_CHANNELS = 10;
const MAX_SPDX = 100;

/** The distinct channels of a `stackledger/channel` value, in order written, or undefined when it is malformed. */
export function parseChannels(value: string): string[] | undefined {
  const parts = value.split(',').map(part => part.trim());
  if (parts.some(part => !/^[a-z0-9-]+$/.test(part))) return undefined;
  const distinct = [...new Set(parts)];
  return distinct.length <= MAX_CHANNELS ? distinct : undefined;
}

/** Whether a value is an SPDX licence expression as the catalogue reads it: IDs joined by upper-case `AND`,
 * `OR` or `WITH`, balanced parentheses, an ID first and last. IDs are not looked up in the SPDX list. */
export function isSpdxExpression(value: string): boolean {
  if (value.length > MAX_SPDX) return false;
  const tokens = value.match(/\(|\)|[^\s()]+/g) ?? [];
  let at = 0;
  const id = (token: string | undefined) => token !== undefined && /^[A-Za-z0-9.+:-]+$/.test(token) && !/^(AND|OR|WITH)$/.test(token);
  function term(): boolean {
    const token = tokens[at];
    if (token === '(') { at++; if (!expression()) return false; if (tokens[at] !== ')') return false; at++; return true; }
    if (!id(token)) return false;
    at++; return true;
  }
  function expression(): boolean {
    if (!term()) return false;
    while (tokens[at] === 'AND' || tokens[at] === 'OR' || tokens[at] === 'WITH') { at++; if (!term()) return false; }
    return true;
  }
  return expression() && at === tokens.length;
}

/** The marketplace a `stackledger/marketplace` value names, lower-cased, or undefined when it is not a marketplace name
 * (lowercase letters and digits with single hyphens; upper case accepted). */
export function marketplaceName(value: string): string | undefined {
  const lower = value.replace(/[A-Z]/g, letter => letter.toLowerCase());
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(lower) ? lower : undefined;
}

/** A name compared ignoring ASCII case, as marketplaces and map names are. */
export const lowerAscii = (value: string): string => value.replace(/[A-Z]/g, letter => letter.toLowerCase());

/** The lower-cased name a reference to a `domain` or `system` names: `<name>`, `<kind>:<name>` or
 * `<kind>:default/<name>`, the kind in any case; undefined for another kind, another namespace or a bad form. */
export function targetName(value: unknown, kind: 'domain' | 'system'): string | undefined {
  if (typeof value !== 'string') return undefined;
  if (/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value)) return value.toLowerCase();
  const ref = reference(value);
  return ref && ref.kind === kind && ref.namespace === 'default' ? ref.name : undefined;
}
