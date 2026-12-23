import { ParticipantPortalClient } from "@/components/ParticipantPortalClient";

interface PageProps {
  params: Promise<{ token: string }>;
}

export default async function ParticipantMagicPage({ params }: PageProps) {
  const { token } = await params;
  return <ParticipantPortalClient token={token} />;
}
