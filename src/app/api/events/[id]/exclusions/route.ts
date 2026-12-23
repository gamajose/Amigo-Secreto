import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createExclusionSchema } from "@/lib/validation";
import { handleZodError, jsonError, requireOrganizer } from "@/lib/api-helpers";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, context: RouteContext) {
  const { organizer, response } = await requireOrganizer();
  if (response || !organizer) return response!;

  const { id } = await context.params;
  const event = await prisma.event.findFirst({
    where: { id, organizerId: organizer.id },
  });
  if (!event) return jsonError("Evento não encontrado.", 404);

  try {
    const body = await req.json();
    const parsed = createExclusionSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const { giverId, blockedReceiverId, bidirectional, reason } = parsed.data;
    if (giverId === blockedReceiverId) {
      return jsonError("Um participante já nunca tira a si mesmo.");
    }

    const participants = await prisma.participant.findMany({
      where: { id: { in: [giverId, blockedReceiverId] }, eventId: event.id },
      select: { id: true },
    });
    if (participants.length !== 2) {
      return jsonError("Participantes inválidos para este evento.");
    }

    const pairs: Array<{ giverId: string; blockedReceiverId: string }> = [
      { giverId, blockedReceiverId },
    ];
    if (bidirectional) {
      pairs.push({ giverId: blockedReceiverId, blockedReceiverId: giverId });
    }

    const created = [];
    for (const pair of pairs) {
      const ex = await prisma.exclusion.upsert({
        where: {
          eventId_giverId_blockedReceiverId: {
            eventId: event.id,
            giverId: pair.giverId,
            blockedReceiverId: pair.blockedReceiverId,
          },
        },
        update: { reason },
        create: {
          eventId: event.id,
          giverId: pair.giverId,
          blockedReceiverId: pair.blockedReceiverId,
          reason,
        },
        include: {
          giver: { select: { id: true, name: true } },
          blockedReceiver: { select: { id: true, name: true } },
        },
      });
      created.push(ex);
    }

    return NextResponse.json({ exclusions: created }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/events/[id]/exclusions]", err);
    return jsonError("Erro ao criar restrição.", 500);
  }
}
