import Stripe from "stripe";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const stripe = () => new Stripe(process.env["STRIPE_SECRET_KEY"]!);

export async function startCheckout(productId: string, origin: string) {
  const { data: p } = await supabaseAdmin.from("products").select("*").eq("id", productId).eq("published", true).maybeSingle();
  if (!p) throw new Error("Product not found");
  const base = {
    line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: Math.round(Number(p.price) * 100), product_data: { name: p.name } } }],
    metadata: { product_id: p.id },
    success_url: `${origin}/download?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/#products`,
  };
  // Payment methods (card, Cash App) come from the Stripe account's payment-method settings.
  const session = await stripe().checkout.sessions.create({ ...base, mode: "payment" });
  return { url: session.url! };
}

export async function getDownload(sessionId: string) {
  const s = await stripe().checkout.sessions.retrieve(sessionId);
  if (s.payment_status !== "paid") return { status: "unpaid" as const };
  const { data: p } = await supabaseAdmin.from("products").select("name,file_path").eq("id", s.metadata?.["product_id"] ?? "").maybeSingle();
  if (!p) return { status: "missing" as const };
  if (!p.file_path) return { status: "nofile" as const, name: p.name };
  const { data } = await supabaseAdmin.storage.from("product-files").createSignedUrl(p.file_path, 3600, { download: true });
  return { status: "ok" as const, name: p.name, url: data?.signedUrl ?? "" };
}
