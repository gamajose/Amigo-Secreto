import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createGroupSchema } from "@/lib/validation";
import { handleZodError, jsonError, requireOrganizer } from "@/lib/api-helpers";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, context: RouteContext) {
  const { organizer, response } = await requireOrganizer();
  if (response || !organizer) return response!;

  const { id } = await context.params;
  const event = await prisma.event.findFirst({
    where: { id, organizerId: organizer.id },
  });
  if (!event) return jsonError("Evento não encontrado.", 404);

  try {
    const body = await req.json();
    const parsed = createGroupSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const group = await prisma.eventGroup.create({
      data: {
        eventId: event.id,
        name: parsed.data.name,
        color: parsed.data.color,
      },
    });

    return NextResponse.json({ group }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/events/[id]/groups]", err);
    return jsonError("Erro ao criar grupo.", 500);
  }
}
