import { redirect } from "next/navigation";
import { getCurrentOrganizer } from "@/lib/auth";
import { EventManagerClient } from "@/components/EventManagerClient";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EventManagePage({ params }: PageProps) {
  const organizer = await getCurrentOrganizer();
  if (!organizer) {
    redirect("/login");
  }

  const { id } = await params;
  return <EventManagerClient eventId={id} />;
}
