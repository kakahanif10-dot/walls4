import { NextRequest, NextResponse } from "next/server";
import { parseWhopWebhookEvent, verifyWhopWebhookSignature } from "@/lib/whop-verification";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("webhook-signature");
  const webhookId = req.headers.get("webhook-id");
  const webhookTimestamp = req.headers.get("webhook-timestamp");

  if (!verifyWhopWebhookSignature(
    rawBody,
    signature,
    webhookId,
    webhookTimestamp,
    process.env.WHOP_WEBHOOK_SECRET,
  )) {
    return NextResponse.json({ ok: false, error: "Invalid Whop webhook signature." }, { status: 401 });
  }

  try {
    const parsed = parseWhopWebhookEvent(JSON.parse(rawBody || "{}"));
    const configuredProduct = process.env.WHOP_PRODUCT_ID?.trim();
    const matchesProduct = Boolean(configuredProduct && parsed.productId === configuredProduct);

    return NextResponse.json({
      ok: true,
      event: parsed.eventName,
      action: matchesProduct ? parsed.kind : "ignored",
      verified: matchesProduct && parsed.kind !== "ignore",
      persistence: "none",
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid Whop webhook payload." }, { status: 400 });
  }
}
