import { redirect } from "next/navigation";
import { getCurrentOrganizer } from "@/lib/auth";
import { DashboardClient } from "@/components/DashboardClient";

export default async function DashboardPage() {
  const organizer = await getCurrentOrganizer();
  if (!organizer) {
    redirect("/login");
  }

  return <DashboardClient organizer={organizer} />;
}
