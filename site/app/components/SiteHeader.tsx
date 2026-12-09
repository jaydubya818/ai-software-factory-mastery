"use client";

import { usePathname } from "next/navigation";
import { Fragment, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEventHandler, type ReactNode } from "react";
import { CommandPalette } from "./CommandPalette";
import Link from "./GuideLink";
import { ThemeToggle } from "./ThemeToggle";
import { canonicalGuidePagePath, fdlcUrl, GUIDE_ROUTES, guideAssetPath } from "../../lib/paths";

import { primary, guide as guideDestinations, tryLinks, buildLinks, implementations, secondary, fdlcRepository, type NavLink } from "../../lib/global-navigation.generated";

// The FDLC journey groups, in the same order as the FDLC header.
const globalGroups = [["Try", "try", tryLinks], ["Build", "build", buildLinks], ["Implementations", "implementations", implementations]] as const;

type GuideNavLink = readonly [label: string, href: string, isActive: (pathname: string) => boolean];

const guideActiveStates: Record<string, (pathname: string) => boolean> = {
  [GUIDE_ROUTES.home]: (p) => p === GUIDE_ROUTES.home || /^\/guide\/(?:00-front-matter|stages|0[1-6]-(?:understand|design|build|prove|operate|improve))\//.test(p),
  [GUIDE_ROUTES.atlas]: (p) => p === GUIDE_ROUTES.atlas || p === GUIDE_ROUTES.architecture,
  [GUIDE_ROUTES.topics]: (p) => p === GUIDE_ROUTES.topics || p === GUIDE_ROUTES.coverage || p.startsWith(`${GUIDE_ROUTES.home}/appendix/`),
};
const guide: readonly GuideNavLink[] = guideDestinations.map(([label, href]) => [
  label, href, guideActiveStates[href] ?? ((pathname) => pathname === href),
]);

function focusAt(container: HTMLElement | null, index: number) {
  const links = Array.from(container?.querySelectorAll<HTMLAnchorElement>("a[href]") ?? []);
  links.at((index + links.length) % links.length)?.focus();
}

function onMenuKeyDown(event: globalThis.KeyboardEvent, container: HTMLElement | null, close: () => void, returnFocus: () => void) {
  if (event.defaultPrevented || !container?.contains(document.activeElement)) return;
  const nestedDropdown = document.activeElement?.closest(".nav-dropdown.is-open");
  if (nestedDropdown && !nestedDropdown.contains(container)) return;
  const links = Array.from(container.querySelectorAll<HTMLAnchorElement>("a[href]"));
  const index = links.indexOf(document.activeElement as HTMLAnchorElement);
  if (event.key === "Escape") {
    event.preventDefault();
    close();
    returnFocus();
  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    const next = index < 0 ? (step > 0 ? 0 : links.length - 1) : (index + step + links.length) % links.length;
    links[next]?.focus();
  } else if (event.key === "Home" || event.key === "End") {
    event.preventDefault();
    links.at(event.key === "Home" ? 0 : -1)?.focus();

  }
}

function GlobalLink({ children, href, onClick }: { children: ReactNode; href: string; onClick?: MouseEventHandler<HTMLAnchorElement> }) {
  return <a href={fdlcUrl(href)} onClick={onClick}>{children}</a>;
}

function NavDropdown({ active, id, label, links, href, onNavigate, local = false, pathname = "" }: { active: boolean; id: string; label: string; href?: string; onNavigate?: () => void; links: readonly (NavLink | GuideNavLink)[]; local?: boolean; pathname?: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const navigate = (event: globalThis.KeyboardEvent) => onMenuKeyDown(event, panel.current, () => setOpen(false), () => trigger.current?.focus());
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", navigate);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", navigate);
    };
  }, [open]);

  function openAndFocus(index: number) {
    setOpen(true);
    requestAnimationFrame(() => focusAt(panel.current, index));
  }

  function handleTriggerKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      openAndFocus(0);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      openAndFocus(-1);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    }
  }

  return (
    <div className={`nav-dropdown${href ? " nav-dropdown-linked" : ""}${active ? " is-active" : ""}${open ? " is-open" : ""}`} ref={root} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      {href && (local ? <Link href={href} onClick={onNavigate}>{label}</Link> : <GlobalLink href={href} onClick={onNavigate}>{label}</GlobalLink>)}
      <button aria-label={href ? `${label} menu` : undefined} aria-controls={id} aria-expanded={open} onClick={() => setOpen((value) => !value)} onKeyDown={handleTriggerKeyDown} ref={trigger} type="button">
        {!href && label} <span aria-hidden="true">⌄</span>
      </button>
      <div className="nav-dropdown-panel" hidden={!open} id={id} ref={panel}>
        {links.map(([itemLabel, href, isActive]) => local
          ? <Link aria-current={isActive?.(pathname) ? "page" : undefined} href={href} key={href} onClick={() => { setOpen(false); onNavigate?.(); }}>{itemLabel}</Link>
          : <GlobalLink href={href} key={href} onClick={() => { setOpen(false); onNavigate?.(); }}>{itemLabel}</GlobalLink>)}
      </div>
    </div>
  );
}

export function SiteHeader() {
  const pathname = canonicalGuidePagePath(usePathname() ?? "");
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileRoot = useRef<HTMLDivElement>(null);
  const mobileTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (!mobileRoot.current?.contains(event.target as Node)) setMobileOpen(false);
    };
    const navigate = (event: globalThis.KeyboardEvent) => onMenuKeyDown(event, mobileRoot.current?.querySelector("nav") ?? null, () => setMobileOpen(false), () => mobileTrigger.current?.focus());
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", navigate);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", navigate);
    };
  }, [mobileOpen]);

  return (
    <>
    <header className="global-header">
      <div className="global-header-inner">
        <a className="global-logo" href={fdlcUrl()} aria-label="FDLC.ai home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="FDLC.ai — Factory Development Lifecycle" src={guideAssetPath("fdlc-logo-transparent.png")} width={2007} height={784} />
        </a>
        <nav className="desktop-nav" aria-label="Primary navigation">
          {primary.map(([label, href]) => <GlobalLink href={href} key={href}>{label}</GlobalLink>)}
          <NavDropdown active id="guide-navigation" label="Guide" href="/guide" links={guide} local pathname={pathname} />
          {globalGroups.map(([label, id, links]) => <NavDropdown active={false} id={`${id}-navigation`} key={id} label={label} links={links} />)}
          <NavDropdown active={false} id="more-navigation" label="More" links={secondary} />
        </nav>
        <div className="header-utilities"><a className="header-github" href={fdlcRepository} rel="noreferrer" target="_blank" aria-label="FDLC source on GitHub (opens in a new tab)">GitHub <span aria-hidden="true">↗</span></a></div>
        <div className={`global-mobile${mobileOpen ? " is-open" : ""}`} ref={mobileRoot} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setMobileOpen(false); }}>
          <button aria-controls="mobile-navigation" aria-expanded={mobileOpen} aria-label="Open navigation" onClick={(event) => { event.currentTarget.focus(); setMobileOpen((value) => !value); }} onKeyDown={(event) => { if (event.key === "Escape") setMobileOpen(false); }} ref={mobileTrigger} type="button">Menu</button>
          <nav aria-label="Mobile navigation" hidden={!mobileOpen} id="mobile-navigation">
            {primary.map(([label, href]) => <GlobalLink href={href} key={href} onClick={() => setMobileOpen(false)}>{label}</GlobalLink>)}
            <NavDropdown active={true} id="mobile-guide-navigation" label="Guide" href="/guide" links={guide} local pathname={pathname} onNavigate={() => setMobileOpen(false)} />
            <Link className="mobile-guide-search" href={GUIDE_ROUTES.search} onClick={() => setMobileOpen(false)}>Search the Guide</Link>
            <a href={fdlcRepository} rel="noreferrer" target="_blank" onClick={() => setMobileOpen(false)}>FDLC source on GitHub <span aria-hidden="true">↗</span></a>
            {([...globalGroups.map(([label, , links]) => [label, links] as const), ["More", secondary] as const]).map(([group, links]) => <Fragment key={group}>
              <span>{group}</span>
              {links.map(([label, href]) => <GlobalLink href={href} key={href} onClick={() => setMobileOpen(false)}>{label}</GlobalLink>)}
            </Fragment>)}
          </nav>
        </div>
      </div>
    </header>
    <aside aria-label="Guide tools" className="guide-utilities"><span>The Guide</span><div className="header-tools"><CommandPalette /><ThemeToggle /></div></aside>
    </>
  );
}
