import Link from "next/link";

import { activityLabel, type Activity } from "@/domain/activity";

import { formatShortDate, localDay } from "../format";
import { EmptyState } from "../shared/states";

export function RecentActivity({ activities }: { activities: Activity[] }) {
  return (
    <section className="panel recent" aria-label="Recent activity">
      <h2>Recent activity</h2>
      {activities.length === 0 ? (
        <EmptyState message="No activity yet." />
      ) : (
        <table>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Type</th>
              <th scope="col">Record</th>
              <th scope="col">Description</th>
            </tr>
          </thead>
          <tbody>
            {activities.map((activity) => (
              <tr key={activity.id}>
                <td className="num">
                  {formatShortDate(localDay(new Date(activity.occurredAt)))}
                </td>
                <td>{activityLabel(activity)}</td>
                <td>
                  <Link className="record" href={`/${activity.recordType}s/${activity.recordId}`}>
                    {activity.recordName}
                  </Link>
                </td>
                <td>{activity.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
