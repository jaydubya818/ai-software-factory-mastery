import type { Metadata } from "next";
import Link from "../../components/GuideLink";
import { appendices } from "../../../lib/content";
import { guidePageMetadata } from "../../../lib/metadata";
import { fdlcUrl, GUIDE_ROUTES, guideContentPath } from "../../../lib/paths";
import { ReferenceSearch } from "../../components/ReferenceSearch";
import { SiteFooter } from "../../components/SiteFooter";
import { SiteHeader } from "../../components/SiteHeader";

export const metadata: Metadata = guidePageMetadata({
  title: "Reference · The AI Software Factory Guide",
  description: "The reference shelf: glossary, case studies, architecture, reliability, execution terminology, and governed Factory admission.",
  canonical: GUIDE_ROUTES.topics,
});

type ShelfChild = { slug: string; title: string; note: string };
type ShelfRow = { letter: string; slug: string; title: string; description: string; use: string; children?: ShelfChild[] };

const shelf: ShelfRow[] = [
  { letter: "A", slug: "appendix/glossary", title: "Canonical glossary", description: "Every term the book uses, defined by the responsibility it owns and by what it does not prove or authorize.", use: "When a chapter uses a word you want pinned down." },
  {
    letter: "B", slug: "appendix/mission-control/01-implementation-maturity-and-evidence-map", title: "Mission Control case studies", description: "Three versioned assessments of the reference control plane — what is implemented, partial, or future, pinned to exact commits.", use: "When you want to see the ideas as running code, gaps included.",
    children: [
      { slug: "appendix/mission-control/01-implementation-maturity-and-evidence-map", title: "Implementation maturity and evidence map", note: "Four evidence states, kept apart" },
      { slug: "appendix/mission-control/02-verification-first-software-factory", title: "Verification-first software factory", note: "Quality contracts, receipts, certificates in practice" },
      { slug: "appendix/mission-control/03-capability-workflow-and-admission-map", title: "Capability, workflow, and admission map", note: "What agents may do, and how a run is admitted" },
    ],
  },
  { letter: "C", slug: "appendix/research/initial-canon", title: "Research canon", description: "The primary sources, papers, protocols, and transcripts the book draws on, with what each one is for.", use: "When you want the source behind a claim." },
  { letter: "D", slug: "appendix/coverage-and-maturity", title: "Coverage and maturity", description: "What the guide covers, how strong the evidence is for each area, and what remains unproven.", use: "When deciding how much to trust a chapter's claims.",
    children: [
      { slug: "appendix/changelog", title: "Changelog", note: "Material changes to scope, terms, and maturity" },
      { slug: "appendix/reviewer-guide", title: "Reviewer guide", note: "How to review the book and what a useful finding looks like" },
    ],
  },
  { letter: "E", slug: "appendix/architecture-communication", title: "Software architecture and system design", description: "How to scope, estimate, design, operate, explain, and defend a production architecture — from core distributed systems through governed agent execution.", use: "Before you have to design or defend a system." },
  { letter: "F", slug: "appendix/principles", title: "Principles to have cold", description: "The book's one-line principles, grouped by concern, each with a plain-English gloss and the chapter that earns it.", use: "When you want the whole book in fifty lines." },
  { letter: "G", slug: "appendix/operator-surfaces", title: "Mission Control operator surfaces", description: "The eleven operational views that make authority, evidence, cost, incidents, and learning visible without creating a second source of truth.", use: "When designing or reviewing the operator experience." },
  { letter: "H", slug: "appendix/context-skills-engineering", title: "Context, skills, and evidence", description: "Five operating practices for treating reusable agent context as governed, measured software assets.", use: "When authoring, admitting, evaluating, or improving skills and context." },
  { letter: "I", slug: "appendix/governed-factory-admission", title: "Governed Factory admission", description: "The exact chain from qualified Factory composition and derived readiness through producer and verifier Attempts.", use: "When designing execution identity, independent verification, or human authority boundaries." },
  { letter: "J", slug: "appendix/factory-system-design-playbook", title: "Factory system design playbook", description: "A workload brief, plan checks, routing and scheduling boundaries, recovery drills, evidence validity, and outcome measurement in one practical review.", use: "Before a new workflow takes on real work, or when reviewing an existing factory line." },
  { letter: "K", slug: "appendix/production-reliability-operations-playbook", title: "Production reliability and incident operations", description: "Failure domains, overload control, graceful degradation, incident response, capacity, and evidence-led operational decisions.", use: "Before production admission, capacity changes, or incident reviews." },
  { letter: "L", slug: "appendix/execution-boundaries-and-terminology", title: "Execution boundaries and canonical terminology", description: "The canonical map for Model, Agent, Loop, Harness, Graph, Runtime, Sandbox, Orchestrator, Control Plane, capabilities, and Factory versions.", use: "When architecture discussions use the same word for different responsibilities." },
  { letter: "M", slug: "appendix/engineering-experience", title: "Build and run your first FDLC software factory", description: "The practical end-to-end lesson: browser Simulator, standalone Node Reference Lab, protected API checks, and qualification report.", use: "When you want to run, break, recover, and verify your first bounded factory." },
  { letter: "N", slug: "appendix/enterprise-multi-factory-delivery", title: "Enterprise multi-factory software delivery", description: "How shared platform infrastructure, capability catalogs, routing, and composition verification coordinate delivery across multiple factories.", use: "When local pass rates on separate teams stop proving the shared business outcome." },
  { letter: "O", slug: "appendix/agentic-system-operating-checks", title: "Agentic systems: practical operating checks", description: "Concrete pre-production checks for boundaries, tool arguments, evaluation separation, and failure handling in agent loops.", use: "Before giving an agent loop recurring work on a real repository." },
];

export default function ReferencePage() {
  const shelfSlugs = new Set(shelf.flatMap((row) => [row.slug, ...(row.children?.map((child) => child.slug) ?? [])]));
  return (
    <>
      <SiteHeader />
      <main className="interior-page topics-page" id="main-content" tabIndex={-1}>
        <header className="page-intro shelf-intro">
          <span className="eyebrow">Reference</span>
          <h1>The reference shelf.</h1>
          <p>{shelf.length} reference groups you reach for while reading, not a sequence to read through. Use the sequential <Link href={GUIDE_ROUTES.home}>table of contents</Link> to learn in order; use this shelf when you need a specific glossary term, practical lab, playbook, or case study.</p>
        </header>

        <aside className="reference-standard"><div><strong>The FDLC Specification</strong><p>The normative model, artifact contracts, and conformance requirements behind this guide.</p></div><a className="button button-secondary" href={fdlcUrl("/specification")}>Read the Specification <span aria-hidden="true">→</span></a></aside>

        <ReferenceSearch />

        <ol className="shelf">
          {shelf.map((row) => (
            <li className="shelf-row" key={row.letter} id={row.slug.split("/")[1]}>
              <span className="shelf-letter" aria-hidden="true">{row.letter}</span>
              <div className="shelf-body">
                <Link className="shelf-title" href={guideContentPath(row.slug)}><h2>{row.title}</h2><span aria-hidden="true">→</span></Link>
                <p>{row.description}</p>
                {row.children && (
                  <ul className="shelf-children">
                    {row.children.map((child) => <li key={child.slug}><Link href={guideContentPath(child.slug)}><strong>{child.title}</strong><span>{child.note}</span></Link></li>)}
                  </ul>
                )}
              </div>
              <div className="shelf-use"><small>Reach for it</small><span>{row.use}</span></div>
            </li>
          ))}
        </ol>
        <p className="reference-count">{shelfSlugs.size} of {appendices.length} reference documents indexed here. Chapters live in the <Link href={GUIDE_ROUTES.home}>table of contents</Link>.</p>
      </main>
      <SiteFooter />
    </>
  );
}
