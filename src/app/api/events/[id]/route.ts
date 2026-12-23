import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateEventSchema } from "@/lib/validation";
import { handleZodError, jsonError, requireOrganizer } from "@/lib/api-helpers";
import { validateDrawFeasibility } from "@/lib/draw-engine";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, context: RouteContext) {
  const { organizer, response } = await requireOrganizer();
  if (response || !organizer) return response!;

  const { id } = await context.params;
  const event = await prisma.event.findFirst({
    where: { id, organizerId: organizer.id },
    include: {
      groups: {
        orderBy: { createdAt: "asc" },
      },
      participants: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          eventId: true,
          groupId: true,
          name: true,
          nickname: true,
          phone: true,
          cpfLast4: true,
          pin: true,
          magicToken: true,
          confirmed: true,
          revealedAt: true,
          dislikes: true,
          clothingSize: true,
          createdAt: true,
          _count: { select: { wishlistItems: true } },
        },
      },
      exclusions: {
        orderBy: { createdAt: "asc" },
        include: {
          giver: { select: { id: true, name: true } },
          blockedReceiver: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!event) return jsonError("Evento não encontrado.", 404);

  const drawCheck = validateDrawFeasibility({
    participants: event.participants.map((p) => ({
      id: p.id,
      name: p.name,
      groupId: p.groupId,
    })),
    grouped: event.grouped,
    exclusions: event.exclusions.map((e) => ({
      giverId: e.giverId,
      blockedReceiverId: e.blockedReceiverId,
    })),
  });

  return NextResponse.json({
    event: {
      ...event,
      drawCheck,
    },
  });
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  const { organizer, response } = await requireOrganizer();
  if (response || !organizer) return response!;

  const { id } = await context.params;
  const existing = await prisma.event.findFirst({
    where: { id, organizerId: organizer.id },
  });
  if (!existing) return jsonError("Evento não encontrado.", 404);

  try {
    const body = await req.json();
    const parsed = updateEventSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const data = parsed.data;
    const updateData: Record<string, unknown> = {};

    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.mode !== undefined) updateData.mode = data.mode;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.grouped !== undefined) updateData.grouped = data.grouped;
    if (data.allowSelfJoin !== undefined) updateData.allowSelfJoin = data.allowSelfJoin;
    if (data.minBudget !== undefined) updateData.minBudget = data.minBudget;
    if (data.maxBudget !== undefined) updateData.maxBudget = data.maxBudget;
    if (data.location !== undefined) updateData.location = data.location;
    if (data.rules !== undefined) updateData.rules = data.rules;
    if (data.eventDate !== undefined) {
      if (!data.eventDate) {
        updateData.eventDate = null;
      } else {
        const d = new Date(data.eventDate);
        updateData.eventDate = Number.isNaN(d.getTime()) ? null : d;
      }
    }

    const updated = await prisma.event.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ event: updated });
  } catch (err) {
    console.error("[PATCH /api/events/[id]]", err);
    return jsonError("Erro ao atualizar evento.", 500);
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const { organizer, response } = await requireOrganizer();
  if (response || !organizer) return response!;

  const { id } = await context.params;
  const existing = await prisma.event.findFirst({
    where: { id, organizerId: organizer.id },
  });
  if (!existing) return jsonError("Evento não encontrado.", 404);

  await prisma.event.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
