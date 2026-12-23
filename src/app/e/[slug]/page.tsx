import { PublicEventClient } from "@/components/PublicEventClient";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function PublicEventPage({ params }: PageProps) {
  const { slug } = await params;
  return <PublicEventClient slug={slug} />;
}
