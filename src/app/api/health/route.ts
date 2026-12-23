import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    app: "moxy",
    status: "scaffold-ready",
    engine: "v1-available",
    timestamp: new Date().toISOString(),
  });
}
