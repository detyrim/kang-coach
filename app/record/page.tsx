import SourceHead from "@/components/SourceHead";
import { allDays } from "@/lib/data/sample";

// Private app: photo of a handwritten page → AI reads it → the user checks
// and locks it → it becomes a tier 2 record. The demo shows only the result.
export default function RecordPage() {
  const withJournal = allDays().filter((d) => d.journal.length > 0).reverse();
  return (
    <main>
      <div>
        <h1>Record</h1>
        <div className="sub">손글씨 일기 → 판독 → 본인 확인 → 기록(tier 2)</div>
      </div>
      <section className="card card-missing">
        <p className="muted">
          실제 앱은 일기 사진을 AI가 읽고, 본인이 확인·잠금한 값만 기록으로 남깁니다. 공개 데모에는
          사진 올리기 기능이 없습니다(데모 미지원). 아래는 지어낸 예시 기록입니다.
        </p>
      </section>
      {withJournal.map((d) => (
        <section key={d.calendarDate} className="card card-human">
          <SourceHead icon="✍️" title="일기" source="RECORD" tier={2} date={d.calendarDate} />
          {d.journal.map((j) => (
            <div key={j.kind} className="journal-row">
              <span>{j.kind}</span>
              <b>{j.value}{j.unit ?? ""}</b>
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}
