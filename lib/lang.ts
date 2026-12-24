// The demo speaks English and Korean. Only words change: the rules, the
// numbers and what the coach may read are the same in both.

export type Lang = "en" | "ko";
export const LANG_COOKIE = "lang";

/** English unless Korean was chosen. */
export const parseLang = (v: unknown): Lang => (v === "ko" ? "ko" : "en");

/** `const t = say(lang)`, then `t("Lock", "잠그기")`. Both languages stay side by side. */
export const say = (lang: Lang) => (en: string, ko: string) => (lang === "ko" ? ko : en);
