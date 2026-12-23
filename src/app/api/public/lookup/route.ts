import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashCpf, normalizeDigits } from "@/lib/crypto";
import { participantLookupSchema } from "@/lib/validation";
import { handleZodError, jsonError } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = participantLookupSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const slug = parsed.data.slug.trim().toUpperCase();
    const rawIdentifier = parsed.data.identifier.trim();
    const digits = normalizeDigits(rawIdentifier);

    const event = await prisma.event.findUnique({ where: { slug } });
    if (!event) {
      return jsonError(
        "Evento não encontrado. Confira o código compartilhado pelo organizador.",
        404
      );
    }

    // 1) Try exact 6-digit PIN match
    let participant =
      digits.length === 6
        ? await prisma.participant.findFirst({
            where: { eventId: event.id, pin: digits },
            select: { magicToken: true, name: true },
          })
        : null;

    // 2) Try CPF hash match (typically 11 digits)
    if (!participant && digits.length >= 11) {
      const { hash } = hashCpf(digits);
      if (hash) {
        participant = await prisma.participant.findFirst({
          where: { eventId: event.id, cpfHash: hash },
          select: { magicToken: true, name: true },
        });
      }
    }

    // 3) Try Phone digits match (last 9-11 digits or exact)
    if (!participant && digits.length >= 8) {
      const candidates = await prisma.participant.findMany({
        where: { eventId: event.id, NOT: { phone: "" } },
        select: { magicToken: true, name: true, phone: true },
      });
      const tail = digits.slice(-9);
      const found = candidates.find(
        (c) => c.phone === digits || (c.phone.length >= 8 && c.phone.endsWith(tail))
      );
      if (found) {
        participant = { magicToken: found.magicToken, name: found.name };
      }
    }

    if (!participant) {
      return jsonError(
        "Não encontramos seu cadastro neste evento. Confira seu PIN de 6 dígitos, CPF ou telefone, ou peça seu link direto ao organizador.",
        404
      );
    }

    return NextResponse.json({
      magicToken: participant.magicToken,
      name: participant.name,
    });
  } catch (err) {
    console.error("[POST /api/public/lookup]", err);
    return jsonError("Erro ao buscar participante.", 500);
  }
}
