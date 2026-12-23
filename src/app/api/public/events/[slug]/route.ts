import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api-helpers";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(_req: NextRequest, context: RouteContext) {
  const { slug } = await context.params;
  const normalizedSlug = slug.trim().toUpperCase();

  const event = await prisma.event.findUnique({
    where: { slug: normalizedSlug },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      mode: true,
      status: true,
      grouped: true,
      allowSelfJoin: true,
      minBudget: true,
      maxBudget: true,
      eventDate: true,
      location: true,
      rules: true,
      drawnAt: true,
      organizer: { select: { name: true } },
      groups: {
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, color: true },
      },
      _count: { select: { participants: true } },
    },
  });

  if (!event) {
    return jsonError("Evento não encontrado. Verifique o código informado.", 404);
  }

  return NextResponse.json({ event });
}
