import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookie, signSessionToken, verifyPassword } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import { handleZodError, jsonError } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const { email, password } = parsed.data;
    const organizer = await prisma.organizer.findUnique({ where: { email } });

    if (!organizer || !verifyPassword(password, organizer.passwordHash)) {
      return jsonError("E-mail ou senha incorretos.", 401);
    }

    const token = signSessionToken(organizer);
    await setSessionCookie(token);

    return NextResponse.json({
      organizer: {
        id: organizer.id,
        name: organizer.name,
        email: organizer.email,
        createdAt: organizer.createdAt,
      },
    });
  } catch (err) {
    console.error("[POST /api/auth/login]", err);
    return jsonError("Erro ao fazer login.", 500);
  }
}
