import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { executeSmartDraw } from "@/lib/draw-engine";
import { encryptMatch } from "@/lib/crypto";
import { jsonError, requireOrganizer } from "@/lib/api-helpers";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, context: RouteContext) {
  const { organizer, response } = await requireOrganizer();
  if (response || !organizer) return response!;

  const { id } = await context.params;
  const event = await prisma.event.findFirst({
    where: { id, organizerId: organizer.id },
    include: {
      participants: {
        select: { id: true, name: true, groupId: true },
      },
      exclusions: {
        select: { giverId: true, blockedReceiverId: true },
      },
    },
  });
  if (!event) return jsonError("Evento não encontrado.", 404);

  let forceRedraw = false;
  try {
    const body = await req.json();
    forceRedraw = Boolean(body?.forceRedraw);
  } catch {
    // Empty body is fine
  }

  if (event.status === "DRAWN" && !forceRedraw) {
    return jsonError(
      "O sorteio já foi realizado. Confirme se deseja refazer o sorteio.",
      409
    );
  }

  const result = executeSmartDraw({
    participants: event.participants,
    grouped: event.grouped,
    exclusions: event.exclusions,
  });

  if (!result.ok) {
    return jsonError(result.error, 422);
  }

  const nextVersion = event.drawVersion + 1;
  const now = new Date();

  await prisma.$transaction([
    ...event.participants.map((p) => {
      const targetId = result.assignments.get(p.id)!;
      const encrypted = encryptMatch(event.id, p.id, {
        targetId,
        drawVersion: nextVersion,
      });
      return prisma.participant.update({
        where: { id: p.id },
        data: {
          encryptedMatch: encrypted,
          revealedAt: null,
        },
      });
    }),
    prisma.event.update({
      where: { id: event.id },
      data: {
        status: "DRAWN",
        drawnAt: now,
        drawVersion: nextVersion,
      },
    }),
  ]);

  return NextResponse.json({
    ok: true,
    drawnAt: now,
    drawVersion: nextVersion,
    participantsMatched: event.participants.length,
  });
}

/**
 * Reopen an event (clears encrypted matches so participants/rules can be edited again).
 */
export async function DELETE(_req: NextRequest, context: RouteContext) {
  const { organizer, response } = await requireOrganizer();
  if (response || !organizer) return response!;

  const { id } = await context.params;
  const event = await prisma.event.findFirst({
    where: { id, organizerId: organizer.id },
  });
  if (!event) return jsonError("Evento não encontrado.", 404);

  await prisma.$transaction([
    prisma.participant.updateMany({
      where: { eventId: event.id },
      data: { encryptedMatch: "", revealedAt: null },
    }),
    prisma.event.update({
      where: { id: event.id },
      data: { status: "OPEN", drawnAt: null },
    }),
  ]);

  return NextResponse.json({ ok: true });
}
