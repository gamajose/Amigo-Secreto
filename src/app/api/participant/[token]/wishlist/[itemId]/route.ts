import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api-helpers";

interface RouteContext {
  params: Promise<{ token: string; itemId: string }>;
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const { token, itemId } = await context.params;
  const participant = await prisma.participant.findUnique({
    where: { magicToken: token },
    select: { id: true },
  });
  if (!participant) return jsonError("Participante não encontrado.", 404);

  const deleted = await prisma.wishlistItem.deleteMany({
    where: { id: itemId, participantId: participant.id },
  });
  if (deleted.count === 0) return jsonError("Item não encontrado.", 404);

  return NextResponse.json({ ok: true });
}
