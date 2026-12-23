import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, requireOrganizer } from "@/lib/api-helpers";

interface RouteContext {
  params: Promise<{ id: string; exclusionId: string }>;
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const { organizer, response } = await requireOrganizer();
  if (response || !organizer) return response!;

  const { id, exclusionId } = await context.params;
  const event = await prisma.event.findFirst({
    where: { id, organizerId: organizer.id },
  });
  if (!event) return jsonError("Evento não encontrado.", 404);

  const deleted = await prisma.exclusion.deleteMany({
    where: { id: exclusionId, eventId: event.id },
  });
  if (deleted.count === 0) return jsonError("Restrição não encontrada.", 404);

  return NextResponse.json({ ok: true });
}
