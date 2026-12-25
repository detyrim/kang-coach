"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/coach", label: "Coach", icon: <path d="M12 4c4.7 0 8.5 3.1 8.5 7s-3.8 7-8.5 7c-.9 0-1.8-.1-2.6-.3L5 20l.9-3.7C4.4 15 3.5 13.1 3.5 11c0-3.9 3.8-7 8.5-7Z" /> },
  { href: "/dashboard", label: "Dashboard", icon: <path d="M5 13v6M12 5v14M19 10v9" /> },
  { href: "/record", label: "Record", icon: <path d="m5 19 .9-4L15.5 5.4a2.1 2.1 0 0 1 3 3L9 18.1 5 19ZM13.5 7.5l3 3" /> },
] as const;

/** Moves the marker to the tapped tab while its page is still loading. */
function Pending() {
  return useLinkStatus().pending ? <span data-pending hidden /> : null;
}

export default function TabBar({ label }: { label: string }) {
  const pathname = usePathname();
  return (
    <nav className="tabs" aria-label={label}>
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} transitionTypes={["tab"]} aria-current={pathname.startsWith(t.href) ? "page" : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden>{t.icon}</svg>
          {t.label}
          <Pending />
        </Link>
      ))}
    </nav>
  );
}
