import { tierLabel } from "@/lib/domain/tier";
import type { EvidenceTier } from "@/lib/domain/types";
import type { Lang } from "@/lib/lang";

/** Card header: what it is, where it came from, how much to trust it. */
export default function SourceHead(props: {
  icon: string;
  title: string;
  source: string;
  tier: EvidenceTier;
  lang: Lang;
  date?: string;
}) {
  return (
    <div className="card-head">
      <span aria-hidden>{props.icon}</span>
      <b>{props.title}</b>
      <span className="chip">{props.source}</span>
      <span className="tier">{tierLabel(props.tier, props.lang)}</span>
      {props.date && <span className="date">{props.date}</span>}
    </div>
  );
}
