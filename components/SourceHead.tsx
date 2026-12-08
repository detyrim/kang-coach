import { tierLabel } from "@/lib/domain/tier";
import type { EvidenceTier } from "@/lib/domain/types";

/** Card header: what it is, where it came from, how much to trust it. */
export default function SourceHead(props: {
  icon: string;
  title: string;
  source: string;
  tier: EvidenceTier;
  date?: string;
}) {
  return (
    <div className="card-head">
      <span aria-hidden>{props.icon}</span>
      <b>{props.title}</b>
      <span className="chip">{props.source}</span>
      <span className="tier">{tierLabel(props.tier)}</span>
      {props.date && <span className="date">{props.date}</span>}
    </div>
  );
}
