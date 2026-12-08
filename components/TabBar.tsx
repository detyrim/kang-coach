"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/coach", label: "Coach" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/record", label: "Record" },
] as const;

export default function TabBar() {
  const pathname = usePathname();
  return (
    <nav className="tabs">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} className={pathname?.startsWith(t.href) ? "active" : ""}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
