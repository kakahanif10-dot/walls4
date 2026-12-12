import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({ error: "Please sign in using your Whop license key." }, { status: 410 });
}

export async function DELETE() {
  return new NextResponse(null, { status: 204 });
}
