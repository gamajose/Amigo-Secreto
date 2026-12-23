import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateEventSlug } from "@/lib/crypto";
import { createEventSchema } from "@/lib/validation";
import { handleZodError, jsonError, requireOrganizer } from "@/lib/api-helpers";
import { getEventMode } from "@/lib/modes";

export async function GET() {
  const { organizer, response } = await requireOrganizer();
  if (response || !organizer) return response!;

  const events = await prisma.event.findMany({
    where: { organizerId: organizer.id },
    orderBy: { createdAt: "desc" },
    include: {
      participants: {
        select: {
          id: true,
          confirmed: true,
          revealedAt: true,
          _count: { select: { wishlistItems: true } },
        },
      },
      _count: { select: { groups: true, exclusions: true } },
    },
  });

  const formatted = events.map((ev) => ({
    id: ev.id,
    slug: ev.slug,
    title: ev.title,
    description: ev.description,
    mode: ev.mode,
    status: ev.status,
    grouped: ev.grouped,
    allowSelfJoin: ev.allowSelfJoin,
    minBudget: ev.minBudget,
    maxBudget: ev.maxBudget,
    eventDate: ev.eventDate,
    location: ev.location,
    drawnAt: ev.drawnAt,
    createdAt: ev.createdAt,
    stats: {
      totalParticipants: ev.participants.length,
      confirmedCount: ev.participants.filter((p) => p.confirmed).length,
      revealedCount: ev.participants.filter((p) => p.revealedAt !== null).length,
      wishlistReadyCount: ev.participants.filter((p) => p._count.wishlistItems > 0).length,
      groupsCount: ev._count.groups,
      exclusionsCount: ev._count.exclusions,
    },
  }));

  return NextResponse.json({ events: formatted });
}

export async function POST(req: NextRequest) {
  const { organizer, response } = await requireOrganizer();
  if (response || !organizer) return response!;

  try {
    const body = await req.json();
    const parsed = createEventSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const data = parsed.data;
    if (
      data.minBudget !== null &&
      data.minBudget !== undefined &&
      data.maxBudget !== null &&
      data.maxBudget !== undefined &&
      data.minBudget > data.maxBudget
    ) {
      return jsonError("O valor mínimo não pode ser maior que o valor máximo.");
    }

    let slug = generateEventSlug(data.title);
    for (let i = 0; i < 5; i++) {
      const exists = await prisma.event.findUnique({ where: { slug } });
      if (!exists) break;
      slug = generateEventSlug(data.title);
    }

    const modeCfg = getEventMode(data.mode);
    const parsedDate =
      data.eventDate && data.eventDate.trim() !== ""
        ? new Date(data.eventDate)
        : null;

    const event = await prisma.event.create({
      data: {
        slug,
        organizerId: organizer.id,
        title: data.title,
        description: data.description,
        mode: data.mode,
        status: "OPEN",
        grouped: data.grouped,
        allowSelfJoin: data.allowSelfJoin,
        minBudget: data.minBudget ?? null,
        maxBudget: data.maxBudget ?? null,
        eventDate: parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null,
        location: data.location,
        rules: data.rules || modeCfg.defaultRules,
      },
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/events]", err);
    return jsonError("Erro ao criar evento.", 500);
  }
}
