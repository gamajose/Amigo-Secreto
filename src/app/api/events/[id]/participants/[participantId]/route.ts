import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashCpf, normalizeDigits } from "@/lib/crypto";
import { updateParticipantSchema } from "@/lib/validation";
import { handleZodError, jsonError, requireOrganizer } from "@/lib/api-helpers";

interface RouteContext {
  params: Promise<{ id: string; participantId: string }>;
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  const { organizer, response } = await requireOrganizer();
  if (response || !organizer) return response!;

  const { id, participantId } = await context.params;
  const event = await prisma.event.findFirst({
    where: { id, organizerId: organizer.id },
  });
  if (!event) return jsonError("Evento não encontrado.", 404);

  const existing = await prisma.participant.findFirst({
    where: { id: participantId, eventId: event.id },
  });
  if (!existing) return jsonError("Participante não encontrado.", 404);

  try {
    const body = await req.json();
    const parsed = updateParticipantSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const data = parsed.data;
    const updateData: Record<string, unknown> = {};

    if (data.name !== undefined) updateData.name = data.name;
    if (data.nickname !== undefined) updateData.nickname = data.nickname;
    if (data.phone !== undefined) updateData.phone = normalizeDigits(data.phone);
    if (data.confirmed !== undefined) updateData.confirmed = data.confirmed;
    if (data.groupId !== undefined) updateData.groupId = data.groupId || null;
    if (data.cpf !== undefined) {
      const cpfInfo = data.cpf ? hashCpf(data.cpf) : { hash: "", last4: "" };
      updateData.cpfHash = cpfInfo.hash;
      updateData.cpfLast4 = cpfInfo.last4;
    }

    const updated = await prisma.participant.update({
      where: { id: participantId },
      data: updateData,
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
      },
    });

    return NextResponse.json({ participant: updated });
  } catch (err) {
    console.error("[PATCH /api/events/[id]/participants/[participantId]]", err);
    return jsonError("Erro ao atualizar participante.", 500);
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const { organizer, response } = await requireOrganizer();
  if (response || !organizer) return response!;

  const { id, participantId } = await context.params;
  const event = await prisma.event.findFirst({
    where: { id, organizerId: organizer.id },
  });
  if (!event) return jsonError("Evento não encontrado.", 404);

  if (event.status === "DRAWN") {
    return jsonError(
      "Não é possível remover participantes enquanto o sorteio está ativo. Reabra o evento primeiro.",
      400
    );
  }

  const deleted = await prisma.participant.deleteMany({
    where: { id: participantId, eventId: event.id },
  });
  if (deleted.count === 0) return jsonError("Participante não encontrado.", 404);

  return NextResponse.json({ ok: true });
}
