import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  generateMagicToken,
  generatePin,
  hashCpf,
  normalizeDigits,
} from "@/lib/crypto";
import { selfJoinSchema } from "@/lib/validation";
import { handleZodError, jsonError } from "@/lib/api-helpers";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function POST(req: NextRequest, context: RouteContext) {
  const { slug } = await context.params;
  const normalizedSlug = slug.trim().toUpperCase();

  const event = await prisma.event.findUnique({
    where: { slug: normalizedSlug },
  });
  if (!event) return jsonError("Evento não encontrado.", 404);
  if (!event.allowSelfJoin) {
    return jsonError("Este evento aceita apenas participantes cadastrados pelo organizador.", 403);
  }
  if (event.status === "DRAWN" || event.status === "COMPLETED") {
    return jsonError("As inscrições encerraram porque o sorteio já foi realizado.", 400);
  }

  try {
    const body = await req.json();
    const parsed = selfJoinSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const data = parsed.data;
    const groupId = data.groupId || null;
    if (groupId) {
      const group = await prisma.eventGroup.findFirst({
        where: { id: groupId, eventId: event.id },
      });
      if (!group) return jsonError("Grupo selecionado não encontrado.");
    }

    const cpfInfo = data.cpf ? hashCpf(data.cpf) : { hash: "", last4: "" };
    const phoneDigits = data.phone ? normalizeDigits(data.phone) : "";

    // Prevent accidental duplicate registration by same CPF
    if (cpfInfo.hash) {
      const existingByCpf = await prisma.participant.findFirst({
        where: { eventId: event.id, cpfHash: cpfInfo.hash },
      });
      if (existingByCpf) {
        return NextResponse.json({
          participant: {
            id: existingByCpf.id,
            name: existingByCpf.name,
            pin: existingByCpf.pin,
            magicToken: existingByCpf.magicToken,
          },
          alreadyRegistered: true,
        });
      }
    }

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
        confirmed: true,
      },
      select: {
        id: true,
        name: true,
        pin: true,
        magicToken: true,
      },
    });

    return NextResponse.json({ participant, alreadyRegistered: false }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/public/events/[slug]/join]", err);
    return jsonError("Erro ao realizar inscrição.", 500);
  }
}
