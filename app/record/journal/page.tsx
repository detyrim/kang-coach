import Link from "next/link";
import JournalDemo from "@/components/JournalDemo";
import { say } from "@/lib/lang";
import { currentLang } from "@/lib/server/lang";

export default async function JournalPage() {
  const lang = await currentLang();
  const t = say(lang);
  return (
    <main>
      <div>
        <Link href="/record" transitionTypes={["pop"]} className="sub">← Record</Link>
        <h1>{t("How a journal becomes a record", "일기가 기록이 되는 과정")}</h1>
        <p className="muted">
          {t(
            "This journal is made up. You can change it: what you type isn't saved or sent. The AI's reply was written in advance, with deliberate mistakes.",
            "지어낸 일기입니다. 고쳐 써 볼 수 있고, 입력한 글은 저장하거나 보내지 않습니다. AI의 답은 미리 적어 둔 것이고, 일부러 틀린 글을 섞었습니다.",
          )}
        </p>
      </div>
      <JournalDemo key={lang} lang={lang} />
    </main>
  );
}
