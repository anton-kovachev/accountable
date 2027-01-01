import { notFound } from "next/navigation";

import { DealDetail } from "@/presentation/deals/deal-detail";

export default async function DealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d{0,14}$/.test(id)) notFound();
  return <DealDetail id={Number(id)} />;
}
