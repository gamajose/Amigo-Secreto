import { NextResponse } from "next/server";
import { getCurrentOrganizer } from "@/lib/auth";

export async function GET() {
  const organizer = await getCurrentOrganizer();
  return NextResponse.json({ organizer });
}
