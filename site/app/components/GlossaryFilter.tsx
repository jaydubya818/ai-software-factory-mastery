"use client";

import { useEffect, useState } from "react";

const CORE_TERMS: readonly [label: string, id: string][] = [
  ["Factory Version", "term-factory-version"],
  ["WorkOrder", "term-workorder"],
  ["Attempt", "term-attempt"],
  ["Candidate", "term-candidate"],
  ["Harness", "term-harness"],
  ["Evidence", "term-evidence"],
  ["Human Authority", "term-human-authority"],
  ["Outcome", "term-outcome"],
  ["Quality Contract", "term-quality-contract"],
  ["Verification Subject", "term-verification-subject"],
  ["Control Plane", "term-control-plane"],
  ["Execution Profile", "term-execution-profile"],
];

export function GlossaryFilter() {
  const [filter, setFilter] = useState("");
  const [counts, setCounts] = useState<{ shown: number; total: number } | null>(null);

  function updateFilter(nextValue: string) {
    setFilter(nextValue);
    const entries = Array.from(document.querySelectorAll<HTMLElement>(".markdown-body .glossary-entry"));
    if (!entries.length) {
      setCounts(null);
      return;
    }
    const normalized = nextValue.trim().toLowerCase();
    let shown = 0;
    for (const entry of entries) {
      const match = !normalized || (entry.textContent ?? "").toLowerCase().includes(normalized);
      entry.hidden = !match;
      if (match) shown += 1;
    }
    setCounts({ shown, total: entries.length });
  }

  useEffect(() => {
    return () => {
      const entries = Array.from(document.querySelectorAll<HTMLElement>(".markdown-body .glossary-entry"));
      for (const entry of entries) entry.hidden = false;
    };
  }, []);

  return (
    <section className="glossary-filter" aria-label="Glossary quick navigation and filter">
      <div className="glossary-core-terms">
        <span>Start with 12 core terms</span>
        <div>
          {CORE_TERMS.map(([label, id]) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={() => {
                if (filter) updateFilter("");
              }}
            >
              {label}
            </a>
          ))}
        </div>
      </div>
      <div className="glossary-filter-controls">
        <label htmlFor="glossary-quick-filter">Filter glossary definitions</label>
        <div className="glossary-filter-row">
          <input
            id="glossary-quick-filter"
            type="search"
            value={filter}
            onChange={(event) => updateFilter(event.target.value)}
            placeholder="Filter by term or keyword (e.g., stale, lease, approval)…"
          />
          {filter && (
            <button type="button" className="button button-secondary" onClick={() => updateFilter("")}>
              Clear
            </button>
          )}
        </div>
        {counts && filter.trim() && (
          <p className="glossary-filter-status" role="status" aria-live="polite">
            Showing {counts.shown} of {counts.total} glossary entries matching “{filter.trim()}”.
          </p>
        )}
      </div>
    </section>
  );
}
