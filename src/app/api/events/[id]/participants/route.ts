import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  generateMagicToken,
  generatePin,
  hashCpf,
  normalizeDigits,
} from "@/lib/crypto";
import { bulkParticipantsSchema, createParticipantSchema } from "@/lib/validation";
import { handleZodError, jsonError, requireOrganizer } from "@/lib/api-helpers";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function parseBulkLine(line: string): { name: string; phone: string } | null {
  const cleaned = line
    .replace(/^[\d.\-*•)\s]+/, "")
    .trim();
  if (!cleaned) return null;

  // Support formats: "Nome - (11) 99999-9999", "Nome, 11999999999", "Nome; 11999999999", or just "Nome"
  const parts = cleaned.split(/[;,|]| - /);
  const name = (parts[0] ?? "").trim();
  if (name.length < 2) return null;

  const phoneRaw = (parts[1] ?? "").trim();
  const phone = normalizeDigits(phoneRaw);
  return { name: name.slice(0, 80), phone };
}

export async function POST(req: NextRequest, context: RouteContext) {
  const { organizer, response } = await requireOrganizer();
  if (response || !organizer) return response!;

  const { id } = await context.params;
  const event = await prisma.event.findFirst({
    where: { id, organizerId: organizer.id },
  });
  if (!event) return jsonError("Evento não encontrado.", 404);

  if (event.status === "DRAWN" || event.status === "COMPLETED") {
    return jsonError(
      "O sorteio já foi realizado. Para adicionar novos participantes, refaça o sorteio após incluí-los ou reabra o evento.",
      400
    );
  }

  try {
    const body = await req.json();

    // Bulk import mode
    if (typeof body?.rawText === "string") {
      const parsed = bulkParticipantsSchema.safeParse(body);
      if (!parsed.success) return handleZodError(parsed.error);

      const lines = parsed.data.rawText
        .split(/\r?\n/)
        .map(parseBulkLine)
        .filter((x): x is { name: string; phone: string } => x !== null);

      if (lines.length === 0) {
        return jsonError("Nenhum nome válido encontrado na lista colada.");
      }

      const groupId = parsed.data.groupId || null;
      if (groupId) {
        const group = await prisma.eventGroup.findFirst({
          where: { id: groupId, eventId: event.id },
        });
        if (!group) return jsonError("Grupo selecionado não encontrado.");
      }

      const created = await prisma.$transaction(
        lines.map((entry) =>
          prisma.participant.create({
            data: {
              eventId: event.id,
              groupId,
              name: entry.name,
              phone: entry.phone,
              pin: generatePin(),
              magicToken: generateMagicToken(),
            },
            select: {
              id: true,
              name: true,
              nickname: true,
              phone: true,
              pin: true,
              magicToken: true,
              groupId: true,
              confirmed: true,
              revealedAt: true,
            },
          })
        )
      );

      return NextResponse.json(
        { participants: created, count: created.length },
        { status: 201 }
      );
    }

    // Single participant creation
    const parsed = createParticipantSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const data = parsed.data;
    const groupId = data.groupId || null;
    if (groupId) {
      const group = await prisma.eventGroup.findFirst({
        where: { id: groupId, eventId: event.id },
      });
      if (!group) return jsonError("Grupo não encontrado.");
    }

    const cpfInfo = data.cpf ? hashCpf(data.cpf) : { hash: "", last4: "" };
    const phoneDigits = data.phone ? normalizeDigits(data.phone) : "";

    const participant = await prisma.participant.create({
      data: {
        eventId: event.id,
        groupId,
        name: data.name,
        nickname: data.nickname,
        phone: phoneDigits,
        cpfHash: cpfInfo.hash,
        cpfLast4: cpfInfo.last4,
        pin: generatePin(),
        magicToken: generateMagicToken(),
      },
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
        createdAt: true,
      },
    });

    return NextResponse.json({ participant }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/events/[id]/participants]", err);
    return jsonError("Erro ao adicionar participante.", 500);
  }
}
