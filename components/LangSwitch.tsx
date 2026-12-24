"use client";

import { useRouter } from "next/navigation";
import { LANG_COOKIE, type Lang } from "@/lib/lang";

/** Shows the language you can switch to. The choice stays in this browser. */
export default function LangSwitch({ lang }: { lang: Lang }) {
  const router = useRouter();
  const other: Lang = lang === "ko" ? "en" : "ko";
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
      {other === "ko" ? "한국어" : "English"}
    </button>
  );
}
