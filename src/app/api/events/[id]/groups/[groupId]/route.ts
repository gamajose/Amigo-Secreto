import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, requireOrganizer } from "@/lib/api-helpers";

interface RouteContext {
  params: Promise<{ id: string; groupId: string }>;
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const { organizer, response } = await requireOrganizer();
  if (response || !organizer) return response!;

  const { id, groupId } = await context.params;
  const event = await prisma.event.findFirst({
    where: { id, organizerId: organizer.id },
  });
  if (!event) return jsonError("Evento não encontrado.", 404);

  const deleted = await prisma.eventGroup.deleteMany({
    where: { id: groupId, eventId: event.id },
  });
  if (deleted.count === 0) return jsonError("Grupo não encontrado.", 404);

  return NextResponse.json({ ok: true });
}
