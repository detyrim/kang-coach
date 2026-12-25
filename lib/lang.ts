// The demo speaks English and Korean. Only words change: the rules, the
// numbers and what the coach may read are the same in both.

export type Lang = "en" | "ko";
export const LANG_COOKIE = "lang";

/** English unless Korean was chosen. */
export const parseLang = (v: unknown): Lang => (v === "ko" ? "ko" : "en");

/** Where the web demo keeps the same page in the other language. English is at the top, Korean under /ko. */
export const demoHref = (base: string, lang: Lang, path: string) => `${base}${lang === "ko" ? "/ko" : ""}${path}`;

/** `const t = say(lang)`, then `t("Lock", "잠그기")`. Both languages stay side by side. */
export const say = (lang: Lang) => (en: string, ko: string) => (lang === "ko" ? ko : en);
