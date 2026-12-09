"use client";

import { guideAssetPath, guideContentPath, guideNavigationHref } from "./paths.ts";
import { matchingWords, normalizeSearchText, searchTerms } from "./text.ts";

export type SearchSection = { id: string; heading: string; text: string };
export type SearchDocument = {
  slug: string;
  title: string;
  section: string;
  group: string | null;
  chapter: number | null;
  stage: number | null;
  contentType: string;
  description: string;
  sections: SearchSection[];
};
export type SearchHit = {
  document: SearchDocument;
  section: SearchSection | null;
  excerpt: string;
  href: string;
  relevance: number;
};

let cache: Promise<SearchDocument[]> | null = null;

/** Fetch the full-text index only when a search surface mounts. */
export function loadSearchIndex(): Promise<SearchDocument[]> {
  if (!cache) {
    cache = fetch(guideAssetPath("search-index.json")).then((response) => {
      if (!response.ok) throw new Error(`search index ${response.status}`);
      return response.json() as Promise<SearchDocument[]>;
    });
    cache.catch(() => { cache = null; });
  }
  return cache;
}

const padded = (value: string) => ` ${normalizeSearchText(value)} `;
function prepare(index: SearchDocument[]) {
  return index.map((document) => ({
    document, title: padded(document.title), description: padded(document.description),
    sections: document.sections.map((section) => ({ section, heading: padded(section.heading), body: padded(section.text) })),
  }));
}
const prepared = new WeakMap<SearchDocument[], ReturnType<typeof prepare>>();

function excerptFor(text: string, terms: string[], width = 180) {
  const first = matchingWords(text, terms)[0]?.start ?? 0;
  const start = Math.max(0, first - Math.floor(width / 3));
  const end = Math.min(text.length, start + width);
  return (start ? "…" : "") + text.slice(start, end).trim() + (end < text.length ? "…" : "");
}

function occurrences(text: string, word: string) {
  let count = 0;
  let at = text.indexOf(word);
  while (at >= 0 && count < 4) {
    count++;
    at = text.indexOf(word, at + word.length - 1);
  }
  return count;
}

type BeginnerIntent = {
  phrases: readonly string[];
  requiredWords?: readonly string[];
  boosts: readonly { slug: string; sectionId?: string; bonus: number }[];
};

/** Narrow, tested intent mappings for common newcomer questions. */
const BEGINNER_INTENTS: readonly BeginnerIntent[] = [
  {
    phrases: ["how do i run my first factory", "run my first factory", "build my first factory", "first factory", "start my first factory"],
    requiredWords: ["first", "factory"],
    boosts: [
      { slug: "appendix/engineering-experience", bonus: 500 },
      { slug: "00-front-matter/00-how-to-read-this-guide", bonus: 220 },
    ],
  },
  {
    phrases: ["who can approve release", "who approves release", "approve release", "release approval", "who can approve a release"],
    requiredWords: ["approve", "release"],
    boosts: [
      { slug: "02-design/07-governance-policy-and-risk-proportional-approval", bonus: 500 },
      { slug: "02-design/05-authoritative-records", bonus: 200 },
    ],
  },
  {
    phrases: ["mcp permissions", "mcp permission", "tool permissions"],
    requiredWords: ["mcp", "permission"],
    boosts: [
      { slug: "03-build/18-agent-architecture", sectionId: "tool-access-without-context-bloat", bonus: 320 },
      { slug: "04-prove/33-security", bonus: 180 },
    ],
  },
];

function matchedIntentBoosts(normalizedQuery: string): Map<string, { sectionId?: string; bonus: number }> {
  const paddedQuery = ` ${normalizedQuery} `;
  const boosts = new Map<string, { sectionId?: string; bonus: number }>();
  for (const intent of BEGINNER_INTENTS) {
    const phraseHit = intent.phrases.some((phrase) => paddedQuery.includes(` ${phrase} `));
    const wordsHit = intent.requiredWords
      ? intent.requiredWords.every((word) => paddedQuery.includes(` ${word} `) || paddedQuery.includes(` ${word}s `))
      : false;
    if (!phraseHit && !wordsHit) continue;
    for (const boost of intent.boosts) {
      const existing = boosts.get(boost.slug);
      if (!existing || boost.bonus > existing.bonus) boosts.set(boost.slug, boost);
    }
  }
  return boosts;
}

function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

const CORE_VOCABULARY = [
  "factory", "version", "verification", "verifier", "harness", "approval", "authority",
  "evidence", "governance", "sandbox", "permissions", "skills", "evaluation", "candidate",
  "workorder", "attempt", "control", "plane", "orchestrator", "observability", "rollback",
  "lease", "idempotency", "security", "context", "memory", "routing", "maturity",
];

const vocabCache = new WeakMap<SearchDocument[], string[]>();
function vocabularyFor(index: SearchDocument[]): string[] {
  let vocab = vocabCache.get(index);
  if (vocab) return vocab;
  const words = new Set<string>(CORE_VOCABULARY);
  for (const doc of index) {
    for (const word of normalizeSearchText(doc.title).split(" ")) {
      if (word.length >= 4) words.add(word);
    }
    if (doc.slug === "appendix/glossary") {
      for (const section of doc.sections) {
        for (const word of normalizeSearchText(section.heading).split(" ")) {
          if (word.length >= 4) words.add(word);
        }
      }
    }
  }
  vocab = [...words];
  vocabCache.set(index, vocab);
  return vocab;
}

/** Suggest a spelling correction only when a query yields zero results. */
export function suggestSpelling(index: SearchDocument[], query: string): string | null {
  const terms = searchTerms(query);
  if (!terms.length || terms.length > 5) return null;
  const vocab = vocabularyFor(index);
  const vocabSet = new Set(vocab);
  let changed = false;
  const corrected: string[] = [];
  for (const term of terms) {
    if (vocabSet.has(term) || term.length < 4) {
      corrected.push(term);
      continue;
    }
    let bestWord: string | null = null;
    let bestDist = 3;
    const maxDist = term.length >= 7 ? 2 : 1;
    for (const candidate of vocab) {
      if (Math.abs(candidate.length - term.length) > maxDist) continue;
      if (candidate[0] !== term[0]) continue;
      const dist = damerauLevenshtein(term, candidate);
      if (dist <= maxDist && dist < bestDist) {
        bestDist = dist;
        bestWord = candidate;
      }
    }
    if (bestWord) {
      corrected.push(bestWord);
      changed = true;
    } else {
      return null;
    }
  }
  if (!changed) return null;
  const suggestion = corrected.join(" ");
  return searchDocuments(index, suggestion, 1).length > 0 ? suggestion : null;
}

export function searchDocuments(index: SearchDocument[], query: string, limit = 30): SearchHit[] {
  const normalized = normalizeSearchText(query);
  const terms = searchTerms(query);
  if (!terms.length) return [];
  let rows = prepared.get(index);
  if (!rows) { rows = prepare(index); prepared.set(index, rows); }
  const words = terms.map((term) => ` ${term} `);
  const phrase = ` ${terms.join(" ")} `;
  const intentBoosts = matchedIntentBoosts(normalized);
  const candidates: { document: SearchDocument; section: SearchSection | null; relevance: number }[] = [];
  const seenKeys = new Set<string>();
  const pushCandidate = (document: SearchDocument, section: SearchSection | null, relevance: number) => {
    const key = `${document.slug}#${section?.id ?? ""}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    candidates.push({ document, section, relevance });
  };
  for (const [slug, boost] of intentBoosts) {
    const row = rows.find((item) => item.document.slug === slug);
    if (!row) continue;
    const targetSection = boost.sectionId
      ? row.document.sections.find((sec) => sec.id === boost.sectionId) ?? null
      : null;
    pushCandidate(row.document, targetSection, boost.bonus);
  }
  for (const { document, title, description, sections } of rows) {
    const titleScore = words.reduce((n, word) => n + (title.includes(word) ? 12 : 0) + (description.includes(word) ? 3 : 0), 0);
    if (words.every((word) => title.includes(word))) pushCandidate(document, null, titleScore + (title === phrase ? 65 : 20));
    for (const { section, heading, body } of sections) {
      if (!words.every((word) => heading.includes(word) || body.includes(word))) continue;
      const exact = heading === phrase;
      const relevance = titleScore + (exact ? 80 : 0) + (exact && section.id.startsWith("term-") ? 120 : 0)
        + (terms.length > 1 && body.includes(phrase) ? 10 : 0)
        + words.reduce((n, word) => n + (heading.includes(word) ? 9 : 0) + occurrences(body, word), 0);
      pushCandidate(document, section, relevance);
    }
  }
  return candidates.sort((a, b) => b.relevance - a.relevance).slice(0, limit).map((hit) => ({
    ...hit,
    excerpt: hit.section ? excerptFor(hit.section.text, terms) : hit.document.description,
    href: guideNavigationHref(guideContentPath(hit.document.slug) + (hit.section ? "#" + hit.section.id : "")),
  }));
}
