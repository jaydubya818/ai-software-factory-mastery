"use client";

import { useEffect } from "react";
import { legacyAnchorDestination } from "../../lib/legacy-routes";
import { guideNavigationHref } from "../../lib/paths";

export function LegacyAnchorRedirect({ currentSlug }: { currentSlug: string }) {
  useEffect(() => {
    const destination = legacyAnchorDestination(currentSlug, window.location.hash, window.location.search);
    if (destination) {
      window.location.replace(guideNavigationHref(destination));
      return;
    }
    const rawHash = window.location.hash.replace(/^#/, "");
    if (!rawHash || window.scrollY > 40) return;
    const alignHash = () => {
      if (window.scrollY > 40) return;
      const target = document.getElementById(decodeURIComponent(rawHash));
      if (!target) return;
      const rect = target.getBoundingClientRect();
      if (rect.top < 88 || rect.top > window.innerHeight * 0.75) {
        target.scrollIntoView({ block: "start", behavior: "instant" });
      }
    };
    const frame = requestAnimationFrame(alignHash);
    return () => cancelAnimationFrame(frame);
  }, [currentSlug]);

  return null;
}
