"use client";

import Link from "next/link";
import { useState } from "react";

import { useCompleteFollowUp, useTimeline } from "@/application/use-activities";
import { errorMessage } from "@/application/errors";
import { activityLabel, type Activity, type RecordType } from "@/domain/activity";

import { formatDate, formatDateTime } from "../format";
import { Modal } from "../shared/confirm-dialog";
import { EmptyState, ErrorState, Loading } from "../shared/states";
import { useToast } from "../shared/toaster";
import { ActivityForm } from "./activity-form";

interface TimelineProps {
  recordType: RecordType;
  recordId: number;
  /** Active records and open deals take new activities. */
  canAdd: boolean;
}

/** A record's activities, newest first. */
export function Timeline({ recordType, recordId, canAdd }: TimelineProps) {
  const query = useTimeline(recordType, recordId);
  const complete = useCompleteFollowUp();
  const notify = useToast();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Activity | null>(null);

  function markDone(activity: Activity) {
    complete.mutate(activity.id, {
      onSuccess: () => notify("Follow-up marked done."),
      onError: (error) => notify(errorMessage(error), "failed"),
    });
  }

  let content;
  if (query.error) {
    content = <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  } else if (!query.data) {
    content = <Loading />;
  } else if (query.data.length === 0) {
    content = <EmptyState message="No activity yet." />;
  } else {
    content = (
      <ul className="timeline">
        {query.data.map((activity) => (
          <li key={activity.id}>
            <div className="entry-head">
              <strong>{activityLabel(activity)}</strong>
              <Link className="record" href={`/${activity.recordType}s/${activity.recordId}`}>
                {activity.recordName}
              </Link>
              <span className="num muted">{formatDateTime(activity.occurredAt)}</span>
              <span className="muted">{activity.salespersonName}</span>
              {activity.kind === "user" && !activity.editable && (
                <span className="tag">Read-only</span>
              )}
            </div>
            <p className="entry-text">{activity.description}</p>
            {activity.followUpDate && (
              <p className="entry-follow-up">
                Follow-up: <span className="num">{formatDate(activity.followUpDate)}</span>
                {activity.followUpDone && <span className="tag">Done</span>}
              </p>
            )}
            {(activity.editable || (activity.followUpDate && !activity.followUpDone)) && (
              <div className="row-actions">
                {activity.followUpDate && !activity.followUpDone && (
                  <button
                    type="button"
                    className="button"
                    disabled={complete.isPending && complete.variables === activity.id}
                    onClick={() => markDone(activity)}
                  >
                    Mark done
                  </button>
                )}
                {activity.editable && (
                  <button type="button" className="button" onClick={() => setEditing(activity)}>
                    Edit
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="panel" aria-label="Activity">
      <div className="panel-head">
        <h2>Activity</h2>
        {canAdd && (
          <button type="button" className="button" onClick={() => setAdding(true)}>
            Add activity
          </button>
        )}
      </div>
      {content}
      {(adding || editing) && (
        <Modal
          title={editing ? "Edit activity" : "Add activity"}
          onClose={() => {
            setAdding(false);
            setEditing(null);
          }}
        >
          <ActivityForm
            activity={editing ?? undefined}
            recordType={recordType}
            recordId={recordId}
            onDone={() => {
              setAdding(false);
              setEditing(null);
            }}
          />
        </Modal>
      )}
    </section>
  );
}
