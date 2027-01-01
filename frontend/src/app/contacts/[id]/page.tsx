import { notFound } from "next/navigation";

import { ContactDetail } from "@/presentation/contacts/contact-detail";

export default async function ContactPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d{0,14}$/.test(id)) notFound();
  return <ContactDetail id={Number(id)} />;
}
