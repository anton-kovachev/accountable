"use client";

import { useQuery } from "@tanstack/react-query";

import type { ActivityValues, NewActivity, RecordType } from "@/domain/activity";

import { useGateways } from "./gateway-context";
import { useRecordMutation } from "./use-record-mutation";

export function useTimeline(recordType: RecordType, recordId: number) {
  const { activities } = useGateways();
  return useQuery({
    queryKey: ["activities", recordType, recordId],
    queryFn: () => activities.timeline(recordType, recordId),
  });
}

export function useAddActivity() {
  const { activities } = useGateways();
  return useRecordMutation((values: NewActivity) => activities.add(values));
}

export function useUpdateActivity() {
  const { activities } = useGateways();
  return useRecordMutation(({ id, values }: { id: number; values: ActivityValues }) =>
    activities.update(id, values),
  );
}

export function useCompleteFollowUp() {
  const { activities } = useGateways();
  return useRecordMutation((id: number) => activities.completeFollowUp(id));
}
