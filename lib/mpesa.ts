// M-Pesa Daraja STK Push. With MPESA_* env vars configured this hits the real
// Daraja API (sandbox or production). Without them it runs in simulation mode
// so the entire checkout flow — including payment confirmation — is testable
// end to end in development.

import { db } from "./db";

const ENV = process.env.MPESA_ENV === "production" ? "api" : "sandbox";
const BASE = `https://${ENV}.safaricom.co.ke`;

export function mpesaConfigured(): boolean {
  return !!(
    process.env.MPESA_CONSUMER_KEY &&
    process.env.MPESA_CONSUMER_SECRET &&
    process.env.MPESA_PASSKEY
  );
}

async function getAccessToken(): Promise<string> {
  const auth = Buffer.from(
    `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`
  ).toString("base64");
  const res = await fetch(
    `${BASE}/oauth/v1/generate?grant_type=client_credentials`,
    { headers: { Authorization: `Basic ${auth}` } }
  );
  if (!res.ok) throw new Error("M-Pesa auth failed");
  const data = await res.json();
  return data.access_token;
}

export function normalizePhone(phone: string): string {
  let p = phone.replace(/[\s\-+]/g, "");
  if (p.startsWith("0")) p = "254" + p.slice(1);
  if (p.startsWith("7") || p.startsWith("1")) p = "254" + p;
  return p;
}

export async function stkPush(opts: {
  orderId: string;
  phone: string;
  amount: number; // whole KES
  shortcode: string;
  accountRef: string;
}): Promise<{ mode: "live" | "simulated"; checkoutRequestId: string }> {
  const phone = normalizePhone(opts.phone);

  if (!mpesaConfigured()) {
    // Simulation mode: confirm the payment after a short delay, like a real
    // customer approving the STK prompt on their phone.
    const ref = `SIM-${Date.now().toString(36).toUpperCase()}`;
    setTimeout(async () => {
      try {
        await db.order.update({
          where: { id: opts.orderId },
          data: {
            status: "paid",
            mpesaRef: ref,
            receiptNumber: `RCP-${Date.now().toString(36).toUpperCase()}`,
          },
        });
      } catch {
        // order may have been deleted; nothing to do
      }
    }, 4000);
    return { mode: "simulated", checkoutRequestId: ref };
  }

  const token = await getAccessToken();
  const timestamp = new Date()
    .toISOString()
    .replace(/[-:TZ.]/g, "")
    .slice(0, 14);
  const shortcode = opts.shortcode || "174379"; // Daraja sandbox default
  const password = Buffer.from(
    `${shortcode}${process.env.MPESA_PASSKEY}${timestamp}`
  ).toString("base64");
  const appUrl = process.env.APP_URL || "http://localhost:3000";

  const res = await fetch(`${BASE}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: Math.max(1, Math.round(opts.amount)),
      PartyA: phone,
      PartyB: shortcode,
      PhoneNumber: phone,
      CallBackURL: `${appUrl}/api/mpesa/callback?order=${opts.orderId}`,
      AccountReference: opts.accountRef.slice(0, 12) || "KUZA",
      TransactionDesc: "Online order",
    }),
  });
  const data = await res.json();
  if (data.ResponseCode !== "0") {
    throw new Error(data.errorMessage || "STK push failed");
  }
  return { mode: "live", checkoutRequestId: data.CheckoutRequestID };
}
