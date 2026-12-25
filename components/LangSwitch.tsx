"use client";

import { usePathname, useRouter } from "next/navigation";
import { demoHref, LANG_COOKIE, type Lang } from "@/lib/lang";

/** Shows the language you can switch to. The choice stays in this browser. */
export default function LangSwitch({ lang }: { lang: Lang }) {
  const router = useRouter();
  const path = usePathname();
  const other: Lang = lang === "ko" ? "en" : "ko";
  const name = other === "ko" ? "한국어" : "English";
  if (process.env.NEXT_PUBLIC_DEMO) {
    return <a className="lang" lang={other} href={demoHref(process.env.NEXT_PUBLIC_DEMO_BASE ?? "", other, path)}>{name}</a>;
  }
  return (
    <button
      type="button"
      className="lang"
      lang={other}
      onClick={() => {
        document.cookie = `${LANG_COOKIE}=${other}; path=/; max-age=31536000; samesite=lax`;
        router.refresh();
      }}
    >
      {name}
    </button>
  );
}
