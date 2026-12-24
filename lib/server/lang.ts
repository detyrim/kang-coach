import { cookies } from "next/headers";
import { LANG_COOKIE, parseLang, type Lang } from "@/lib/lang";

/** The language chosen in this browser. */
export async function currentLang(): Promise<Lang> {
  return parseLang((await cookies()).get(LANG_COOKIE)?.value);
}
