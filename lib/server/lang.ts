import { cookies } from "next/headers";
import { LANG_COOKIE, parseLang, type Lang } from "@/lib/lang";

/** The language chosen in this browser. The web demo is built once per language instead. */
export async function currentLang(): Promise<Lang> {
  if (process.env.DEMO_LANG) return parseLang(process.env.DEMO_LANG);
  return parseLang((await cookies()).get(LANG_COOKIE)?.value);
}
