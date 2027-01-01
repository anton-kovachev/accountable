import { notFound } from "next/navigation";

import { OrganizationDetail } from "@/presentation/organizations/organization-detail";

export default async function OrganizationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d{0,14}$/.test(id)) notFound();
  return <OrganizationDetail id={Number(id)} />;
}
