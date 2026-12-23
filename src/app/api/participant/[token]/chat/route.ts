import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  computePairHash,
  decryptMatch,
  decryptMessage,
  encryptMessage,
} from "@/lib/crypto";
import { sendAnonymousMessageSchema } from "@/lib/validation";
import { handleZodError, jsonError } from "@/lib/api-helpers";

interface RouteContext {
  params: Promise<{ token: string }>;
}

async function resolvePairHashes(token: string) {
  const participant = await prisma.participant.findUnique({
    where: { magicToken: token },
    include: {
      event: { select: { id: true, status: true, drawVersion: true } },
    },
  });

  if (!participant) return { error: jsonError("Participante não encontrado.", 404) };
  if (
    (participant.event.status !== "DRAWN" &&
      participant.event.status !== "COMPLETED") ||
    !participant.encryptedMatch
  ) {
    return {
      error: jsonError("O chat anônimo só fica disponível após o sorteio.", 400),
    };
  }

  const eventId = participant.eventId;
  const drawVersion = participant.event.drawVersion;

  // 1) Pair where THIS participant is the GIVER (talking anonymously to who they drew)
  const myMatch = decryptMatch(eventId, participant.id, participant.encryptedMatch);
  const toTargetPairHash =
    myMatch && myMatch.drawVersion === drawVersion
      ? computePairHash(eventId, drawVersion, participant.id, myMatch.targetId)
      : null;

  // 2) Pair where THIS participant is the RECEIVER (talking with their secret santa, whose identity stays hidden!)
  const eventParticipants = await prisma.participant.findMany({
    where: { eventId, NOT: { encryptedMatch: "" } },
    select: { id: true, encryptedMatch: true },
  });

  let fromSantaPairHash: string | null = null;
  for (const candidate of eventParticipants) {
    if (candidate.id === participant.id) continue;
    const decoded = decryptMatch(eventId, candidate.id, candidate.encryptedMatch);
    if (
      decoded &&
      decoded.drawVersion === drawVersion &&
      decoded.targetId === participant.id
    ) {
      fromSantaPairHash = computePairHash(
        eventId,
        drawVersion,
        candidate.id,
        participant.id
      );
      break;
    }
  }

  return {
    participant,
    eventId,
    drawVersion,
    toTargetPairHash,
    fromSantaPairHash,
  };
}

export async function GET(_req: NextRequest, context: RouteContext) {
  const { token } = await context.params;
  const resolved = await resolvePairHashes(token);
  if ("error" in resolved) return resolved.error;

  const { eventId, drawVersion, toTargetPairHash, fromSantaPairHash, participant } =
    resolved;

  const [toTargetRows, fromSantaRows] = await Promise.all([
    toTargetPairHash && participant.revealedAt
      ? prisma.anonymousMessage.findMany({
          where: { eventId, drawVersion, pairHash: toTargetPairHash },
          orderBy: { createdAt: "asc" },
        })
      : Promise.resolve([]),
    fromSantaPairHash
      ? prisma.anonymousMessage.findMany({
          where: { eventId, drawVersion, pairHash: fromSantaPairHash },
          orderBy: { createdAt: "asc" },
        })
      : Promise.resolve([]),
  ]);

  const toTarget = toTargetRows.map((m) => ({
    id: m.id,
    fromMe: m.senderRole === "GIVER",
    body: toTargetPairHash ? decryptMessage(toTargetPairHash, m.encryptedBody) : "",
    createdAt: m.createdAt,
  }));

  const fromSanta = fromSantaRows.map((m) => ({
    id: m.id,
    fromMe: m.senderRole === "RECEIVER",
    body: fromSantaPairHash ? decryptMessage(fromSantaPairHash, m.encryptedBody) : "",
    createdAt: m.createdAt,
  }));

  return NextResponse.json({
    toTarget,
    fromSanta,
    canMessageTarget: Boolean(toTargetPairHash && participant.revealedAt),
    canMessageSanta: Boolean(fromSantaPairHash),
  });
}

export async function POST(req: NextRequest, context: RouteContext) {
  const { token } = await context.params;
  const resolved = await resolvePairHashes(token);
  if ("error" in resolved) return resolved.error;

  try {
    const body = await req.json();
    const parsed = sendAnonymousMessageSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const { channel, body: text } = parsed.data;
    const { eventId, drawVersion, toTargetPairHash, fromSantaPairHash, participant } =
      resolved;

    let pairHash: string | null = null;
    let senderRole: "GIVER" | "RECEIVER";

    if (channel === "TO_TARGET") {
      if (!participant.revealedAt) {
        return jsonError("Revele seu amigo secreto antes de enviar mensagens para ele.", 400);
      }
      pairHash = toTargetPairHash;
      senderRole = "GIVER";
    } else {
      pairHash = fromSantaPairHash;
      senderRole = "RECEIVER";
    }

    if (!pairHash) {
      return jsonError("Canal de mensagens indisponível no momento.", 400);
    }

    const encryptedBody = encryptMessage(pairHash, text);
    const created = await prisma.anonymousMessage.create({
      data: {
        eventId,
        drawVersion,
        pairHash,
        senderRole,
        encryptedBody,
      },
    });

    return NextResponse.json(
      {
        message: {
          id: created.id,
          fromMe: true,
          body: text,
          createdAt: created.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/participant/[token]/chat]", err);
    return jsonError("Erro ao enviar mensagem anônima.", 500);
  }
}
