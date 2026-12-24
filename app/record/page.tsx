import DayDemo from "@/components/DayDemo";
import { SAMPLE_DAY } from "@/lib/data/sampleDay";
import { say } from "@/lib/lang";
import { currentLang } from "@/lib/server/lang";

// Private app: moves, workouts, memos and the journal come from a database.
// The demo runs the same flow on one fictional day, inside the browser.
export default async function RecordPage() {
  const lang = await currentLang();
  return (
    <main>
      <div>
        <h1>Record</h1>
        <div className="sub">{SAMPLE_DAY.date}</div>
        <p className="muted">
          {say(lang)(
            "This day is made up. Try it yourself: what you type isn't saved or sent.",
            "지어낸 하루입니다. 직접 눌러 볼 수 있고, 입력한 글은 저장하거나 보내지 않습니다.",
          )}
        </p>
      </div>
      <DayDemo key={lang} lang={lang} />
    </main>
  );
}
