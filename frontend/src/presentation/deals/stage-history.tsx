import type { StageChange } from "@/domain/deal";
import { isOpenStage, STAGE_LABELS } from "@/domain/stage";

import { formatMoment } from "../format";

function describe({ fromStage, toStage }: StageChange): string {
  if (!fromStage) return `Added in ${STAGE_LABELS[toStage]}`;
  const verb = !isOpenStage(fromStage) && isOpenStage(toStage) ? "Reopened" : "Moved";
  return `${verb} from ${STAGE_LABELS[fromStage]} to ${STAGE_LABELS[toStage]}`;
}

/** The stages a deal has been through, oldest first. */
export function StageHistory({ history }: { history: StageChange[] }) {
  return (
    <ol className="history">
      {history.map((change) => (
        <li key={change.id}>
          <span className="num muted">{formatMoment(change.changedAt)}</span>
          <span>{describe(change)}</span>
        </li>
      ))}
    </ol>
  );
}
