import { NextResponse } from "next/server";
import { runIngestion } from "@/server/ingest";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const report = await runIngestion();
  return NextResponse.json(report);
}
