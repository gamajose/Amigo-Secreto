import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createWishlistItemSchema } from "@/lib/validation";
import { handleZodError, jsonError } from "@/lib/api-helpers";

interface RouteContext {
  params: Promise<{ token: string }>;
}

export async function POST(req: NextRequest, context: RouteContext) {
  const { token } = await context.params;
  const participant = await prisma.participant.findUnique({
    where: { magicToken: token },
    select: { id: true },
  });
  if (!participant) return jsonError("Participante não encontrado.", 404);

  try {
    const body = await req.json();
    const parsed = createWishlistItemSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const item = await prisma.wishlistItem.create({
      data: {
        participantId: participant.id,
        title: parsed.data.title,
        url: parsed.data.url,
        notes: parsed.data.notes,
        priceEstimate: parsed.data.priceEstimate ?? null,
        priority: parsed.data.priority,
      },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/participant/[token]/wishlist]", err);
    return jsonError("Erro ao adicionar item à lista de desejos.", 500);
  }
}
