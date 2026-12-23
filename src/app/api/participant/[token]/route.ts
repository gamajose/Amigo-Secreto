import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decryptMatch } from "@/lib/crypto";
import { updateProfileSchema } from "@/lib/validation";
import { handleZodError, jsonError } from "@/lib/api-helpers";

interface RouteContext {
  params: Promise<{ token: string }>;
}

export async function GET(_req: NextRequest, context: RouteContext) {
  const { token } = await context.params;
  const participant = await prisma.participant.findUnique({
    where: { magicToken: token },
    include: {
      group: { select: { id: true, name: true, color: true } },
      wishlistItems: { orderBy: [{ priority: "asc" }, { createdAt: "desc" }] },
      event: {
        select: {
          id: true,
          slug: true,
          title: true,
          description: true,
          mode: true,
          status: true,
          grouped: true,
          minBudget: true,
          maxBudget: true,
          eventDate: true,
          location: true,
          rules: true,
          drawnAt: true,
          drawVersion: true,
          organizer: { select: { name: true } },
          _count: { select: { participants: true } },
        },
      },
    },
  });

  if (!participant) {
    return jsonError("Link de participante inválido ou expirado.", 404);
  }

  const matchReady =
    (participant.event.status === "DRAWN" ||
      participant.event.status === "COMPLETED") &&
    Boolean(participant.encryptedMatch);

  // Only include decrypted target if the participant has already revealed their envelope
  let target = null;
  if (matchReady && participant.revealedAt) {
    const payload = decryptMatch(
      participant.eventId,
      participant.id,
      participant.encryptedMatch
    );
    if (payload && payload.drawVersion === participant.event.drawVersion) {
      target = await prisma.participant.findUnique({
        where: { id: payload.targetId },
        select: {
          id: true,
          name: true,
          nickname: true,
          clothingSize: true,
          dislikes: true,
          wishlistNotes: true,
          group: { select: { name: true, color: true } },
          wishlistItems: { orderBy: [{ priority: "asc" }, { createdAt: "desc" }] },
        },
      });
    }
  }

  return NextResponse.json({
    event: participant.event,
    participant: {
      id: participant.id,
      name: participant.name,
      nickname: participant.nickname,
      pin: participant.pin,
      confirmed: participant.confirmed,
      revealedAt: participant.revealedAt,
      clothingSize: participant.clothingSize,
      dislikes: participant.dislikes,
      wishlistNotes: participant.wishlistNotes,
      group: participant.group,
      wishlistItems: participant.wishlistItems,
    },
    matchReady,
    target,
  });
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  const { token } = await context.params;
  const participant = await prisma.participant.findUnique({
    where: { magicToken: token },
    select: { id: true },
  });

  if (!participant) return jsonError("Participante não encontrado.", 404);

  try {
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const updated = await prisma.participant.update({
      where: { id: participant.id },
      data: parsed.data,
      select: {
        id: true,
        name: true,
        nickname: true,
        confirmed: true,
        clothingSize: true,
        dislikes: true,
        wishlistNotes: true,
      },
    });

    return NextResponse.json({ participant: updated });
  } catch (err) {
    console.error("[PATCH /api/participant/[token]]", err);
    return jsonError("Erro ao salvar perfil.", 500);
  }
}
