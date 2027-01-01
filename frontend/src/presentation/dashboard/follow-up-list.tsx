"use client";

import Link from "next/link";

import { followUpGroups } from "@/application/dashboard-view-model";
import { errorMessage } from "@/application/errors";
import { useCompleteFollowUp } from "@/application/use-activities";
import type { Activity } from "@/domain/activity";
import type { FollowUps } from "@/domain/dashboard";

import { formatShortDate } from "../format";
import { EmptyState } from "../shared/states";
import { useToast } from "../shared/toaster";

export function FollowUpList({ followUps }: { followUps: FollowUps }) {
  const complete = useCompleteFollowUp();
  const notify = useToast();
  const groups = followUpGroups(followUps);

  function markDone(activity: Activity) {
    complete.mutate(activity.id, {
      onSuccess: () => notify("Follow-up marked done."),
      onError: (error) => notify(errorMessage(error), "failed"),
    });
  }

  return (
    <section className="panel followups" aria-label="Follow-ups">
      <h2>Follow-ups</h2>
      {groups.length === 0 && <EmptyState message="No follow-ups waiting." />}
      {groups.map((group) => (
        <div key={group.name}>
          <h3 className={`group ${group.name}`}>{group.label}</h3>
          <ul aria-label={group.label}>
            {group.items.map((activity) => (
              <li key={activity.id}>
                <span className="num">{formatShortDate(activity.followUpDate!)}</span>
                <span className="task">
                  <strong>{activity.description}</strong>
                  <Link className="muted" href={`/${activity.recordType}s/${activity.recordId}`}>
                    {activity.recordName}
                  </Link>
                </span>
                <button
                  type="button"
                  className="button"
                  aria-label={`Mark done: ${activity.description}`}
                  disabled={complete.isPending && complete.variables === activity.id}
                  onClick={() => markDone(activity)}
                >
                  Mark done
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
