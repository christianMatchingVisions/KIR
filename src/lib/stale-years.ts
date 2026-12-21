/**
 * stale-years.ts — bump out-of-date years in PRESERVED body prose.
 *
 * WHY: a listing page whose heading still reads "Parhaat krypto kasinot 2025"
 * tells a searcher the page is two years old before they read a word of it.
 * The title and description are easy — SEO_OVERRIDES owns those — but the body
 * text comes from the scraped WordPress fragment, which the daily sync
 * regenerates, so editing the fragment would be undone. This is the build-time
 * transform that survives a re-sync.
 *
 * WHY NOT A GENERAL YEAR-BUMPER. The obvious implementation is a regex over
 * "superlative + year" and it is wrong. Measured across dist/ on 2026-12-21,
 * 84 pages match that shape, and many of them are HISTORY:
 *
 *     "Vuoden 2020 parhaat…"              (an award that year)
 *     "vuoden tulokkaaksi 2020"           (newcomer of 2020)
 *     "uudet kasinot 2022"                (what was new in 2022)
 *     "paras tervetuliasbonus 2023"
 *
 * Rewriting those to the current year would turn accurate statements into
 * false ones — the opposite of the point. There is no reliable way to tell
 * "this year means now" from "this year means then" by pattern alone, so the
 * decision stays human: each replacement is written out in full below, exact
 * string in, exact string out, and reviewed in the diff.
 *
 * SAFE BY CONSTRUCTION: a replacement that no longer matches (because the WP
 * source was rewritten) simply does nothing — no crash, no partial edit. The
 * build check below reports any entry that stopped matching so a dead rule
 * gets noticed instead of rotting.
 */

/** One exact-string replacement, scoped to a single page. */
interface YearFix {
  /** Page slug, as it appears in SLUG_TO_TOPLIST_CONFIG / MONEY_SLUGS. */
  slug: string;
  /** Exact substring to find in the rendered body HTML. */
  from: string;
  /** Replacement. */
  to: string;
  /** Why this one is safe to bump — i.e. it means "now", not a date in history. */
  reason: string;
}

const YEAR_FIXES: readonly YearFix[] = [
  /* /kryptokasinot/ — owner request 2026-12-21. Both occurrences head a
   * "best of" listing that is refreshed continuously, so the year means "the
   * current ranking", not a historical award. The page's title and
   * description are bumped to 2027 in seo-overrides.ts at the same time. */
  {
    slug: "kryptokasinot",
    from: "<h2>Parhaat krypto kasinot 2025</h2>",
    to: "<h2>Parhaat krypto kasinot 2027</h2>",
    reason: "Heading of the live ranking, not a historical award.",
  },
  {
    slug: "kryptokasinot",
    from: "Vuoden 2025 parhaat krypto kasinot",
    to: "Vuoden 2027 parhaat krypto kasinot",
    reason: "Opening line of the same live ranking.",
  },
];

/**
 * Apply the year fixes registered for this slug.
 *
 * Pure and order-independent: each fix is an exact string replacement, applied
 * to every occurrence. Slugs with no fixes return the HTML untouched, so this
 * is safe to call for every page.
 */
export function refreshStaleYears(html: string, slug: string): string {
  if (!html) return html;
  let out = html;
  for (const fix of YEAR_FIXES) {
    if (fix.slug !== slug) continue;
    out = out.split(fix.from).join(fix.to);
  }
  return out;
}

/** Every slug that has at least one fix — used by the build check. */
export function slugsWithYearFixes(): string[] {
  return [...new Set(YEAR_FIXES.map((f) => f.slug))];
}

/** The registered fixes, for the build check to verify they still match. */
export function listYearFixes(): readonly YearFix[] {
  return YEAR_FIXES;
}
