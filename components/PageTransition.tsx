"use client";

import { useLayoutEffect, useRef, ViewTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { keepPlace, placeIn } from "@/lib/scroll";

// Moving between pages, modelled on Apple Music. A tab changes in place,
// going into a page slides it in from the right, and going back slides it out.
// The link says which, with transitionTypes. Anything else, such as the phone's
// own swipe back, isn't animated, so the two never play on top of each other.
// The movement itself is at the end of globals.css.
const by = (side: "in" | "out") => ({
  tab: `tab-${side}`,
  push: `push-${side}`,
  pop: `pop-${side}`,
  default: "none",
});

function Page({ path, children }: { path: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // A layout effect out here runs after Next.js has scrolled the new page to the top
  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollTop = placeIn(path);
  }, [path]);
  return (
    <div ref={ref} className="page" onScroll={(e) => keepPlace(path, e.currentTarget.scrollTop)}>
      {children}
    </div>
  );
}

export default function PageTransition({ children }: { children: ReactNode }) {
  const path = usePathname().replace(/(.)\/$/, "$1"); // the web demo's addresses end in a slash
  return (
    <ViewTransition key={path} enter={by("in")} exit={by("out")} default="none">
      <Page path={path}>{children}</Page>
    </ViewTransition>
  );
}
