import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie, signSessionToken } from "@/lib/auth";
import { registerSchema } from "@/lib/validation";
import { handleZodError, jsonError } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const { name, email, password } = parsed.data;

    const existing = await prisma.organizer.findUnique({ where: { email } });
    if (existing) {
      return jsonError("Já existe uma conta cadastrada com este e-mail.", 409);
    }

    const organizer = await prisma.organizer.create({
      data: {
        name,
        email,
        passwordHash: hashPassword(password),
      },
      select: { id: true, name: true, email: true, createdAt: true },
    });

    const token = signSessionToken(organizer);
    await setSessionCookie(token);

    return NextResponse.json({ organizer }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/auth/register]", err);
    return jsonError("Erro ao criar conta. Tente novamente.", 500);
  }
}
