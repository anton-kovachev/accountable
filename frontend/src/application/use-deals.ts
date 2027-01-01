"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { DealMove, DealReopen, DealValues, NewDeal } from "@/domain/deal";

import { useGateways } from "./gateway-context";
import type { DealFilter } from "./ports";
import { useRecordMutation } from "./use-record-mutation";

export function useDeals(filter: DealFilter = {}) {
  const { deals } = useGateways();
  return useQuery({
    queryKey: ["deals", "list", filter],
    queryFn: () => deals.list(filter),
    placeholderData: keepPreviousData,
  });
}

export function useDeal(id: number) {
  const { deals } = useGateways();
  return useQuery({ queryKey: ["deals", id], queryFn: () => deals.get(id) });
}

export function useCreateDeal() {
  const { deals } = useGateways();
  return useRecordMutation((values: NewDeal) => deals.create(values));
}

export function useUpdateDeal(id: number) {
  const { deals } = useGateways();
  return useRecordMutation((values: DealValues) => deals.update(id, values));
}

export function useCancelDeal() {
  const { deals } = useGateways();
  return useRecordMutation((id: number) => deals.cancel(id));
}

export function useRestoreDeal() {
  const { deals } = useGateways();
  return useRecordMutation(({ id, mainContactId }: { id: number; mainContactId?: number }) =>
    deals.restore(id, mainContactId),
  );
}

export function useMoveDeal() {
  const { deals } = useGateways();
  return useRecordMutation(({ id, move }: { id: number; move: DealMove }) =>
    deals.move(id, move),
  );
}

export function useReopenDeal() {
  const { deals } = useGateways();
  return useRecordMutation(({ id, reopen }: { id: number; reopen: DealReopen }) =>
    deals.reopen(id, reopen),
  );
}
