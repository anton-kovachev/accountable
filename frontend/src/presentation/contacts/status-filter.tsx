import { CONTACT_STATUS_LABELS, CONTACT_STATUSES, type ContactStatus } from "@/domain/contact";

export function StatusFilter({
  value,
  onChange,
}: {
  value: ContactStatus | undefined;
  onChange: (status: ContactStatus | undefined) => void;
}) {
  return (
    <select
      aria-label="Status"
      value={value ?? ""}
      onChange={(event) => onChange(CONTACT_STATUSES.find((s) => s === event.target.value))}
    >
      <option value="">All statuses</option>
      {CONTACT_STATUSES.map((status) => (
        <option key={status} value={status}>
          {CONTACT_STATUS_LABELS[status]}
        </option>
      ))}
    </select>
  );
}
