import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getCurrentOrganizer } from "./auth";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleZodError(error: ZodError) {
  const first = error.issues[0];
  return jsonError(first?.message || "Dados inválidos", 400);
}

export async function requireOrganizer() {
  const organizer = await getCurrentOrganizer();
  if (!organizer) {
    return { organizer: null, response: jsonError("Faça login para continuar.", 401) };
  }
  return { organizer, response: null };
}
