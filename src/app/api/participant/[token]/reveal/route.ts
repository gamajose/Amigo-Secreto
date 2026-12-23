import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decryptMatch } from "@/lib/crypto";
import { jsonError } from "@/lib/api-helpers";

interface RouteContext {
  params: Promise<{ token: string }>;
}

export async function POST(_req: NextRequest, context: RouteContext) {
  const { token } = await context.params;
  const participant = await prisma.participant.findUnique({
    where: { magicToken: token },
    include: {
      event: { select: { id: true, status: true, drawVersion: true } },
    },
  });

  if (!participant) return jsonError("Participante não encontrado.", 404);

  if (
    (participant.event.status !== "DRAWN" &&
      participant.event.status !== "COMPLETED") ||
    !participant.encryptedMatch
  ) {
    return jsonError("O sorteio ainda não foi realizado pelo organizador.", 400);
  }

  const payload = decryptMatch(
    participant.eventId,
    participant.id,
    participant.encryptedMatch
  );

  if (!payload || payload.drawVersion !== participant.event.drawVersion) {
    return jsonError("Erro ao decifrar sorteio. Peça ao organizador para verificar.", 500);
  }

  const target = await prisma.participant.findUnique({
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

  if (!target) return jsonError("Amigo sorteado não encontrado.", 404);

  const revealedAt = participant.revealedAt ?? new Date();
  if (!participant.revealedAt) {
    await prisma.participant.update({
      where: { id: participant.id },
      data: { revealedAt, confirmed: true },
    });
  }

  return NextResponse.json({
    revealedAt,
    target,
  });
}
