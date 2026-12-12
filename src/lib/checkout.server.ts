import Stripe from "stripe";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const stripe = () => new Stripe(process.env["STRIPE_SECRET_KEY"]!);

export async function startCheckout(productIds: string[], origin: string) {
  const ids = [...new Set(productIds)];
  if (!ids.length || ids.length > 100) throw new Error("Invalid cart");
  const { data: products, error } = await supabaseAdmin.from("products").select("*").in("id", ids).eq("published", true);
  if (error) throw error;
  if (!products || products.length !== ids.length) throw new Error("A product is no longer available. Remove it from your cart and try again.");
  const base = {
    line_items: products.map((p) => ({ quantity: 1, price_data: { currency: "usd", unit_amount: Math.round(Number(p.price) * 100), product_data: { name: p.name, metadata: { product_id: p.id } } } })),
    success_url: `${origin}/download?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/#products`,
  };
  // Payment methods (card, Cash App) come from the Stripe account's payment-method settings.
  const session = await stripe().checkout.sessions.create({ ...base, mode: "payment" });
  if (!session.url) throw new Error("Checkout unavailable");
  return { url: session.url };
}

export async function getDownload(sessionId: string) {
  const client = stripe();
  const s = await client.checkout.sessions.retrieve(sessionId);
  if (s.payment_status !== "paid") return { status: "unpaid" as const };
  // Older orders stored one product on the session; new carts identify each line item.
  const legacyId = s.metadata?.["product_id"];
  const lines = legacyId ? [] : (await client.checkout.sessions.listLineItems(sessionId, { limit: 100, expand: ["data.price.product"] })).data;
  const purchased = legacyId ? [{ id: legacyId, name: "Purchased product" }] : lines.map((line) => {
    const product = line.price?.product;
    const id = product && typeof product !== "string" && !product.deleted ? product.metadata["product_id"] : undefined;
    return { id, name: line.description ?? "Purchased product" };
  });
  const ids = purchased.flatMap((p) => p.id ? [p.id] : []);
  if (!ids.length) return { status: "missing" as const };
  const { data: products, error } = await supabaseAdmin.from("products").select("id,name,file_path").in("id", ids);
  if (error) throw error;
  const items = await Promise.all(purchased.map(async (item) => {
    const p = products?.find((product) => product.id === item.id);
    if (!p) return { name: item.name, status: "missing" as const, url: "" };
    if (!p.file_path) return { name: p.name, status: "nofile" as const, url: "" };
    const { data, error: fileError } = await supabaseAdmin.storage.from("product-files").createSignedUrl(p.file_path, 3600, { download: true });
    if (fileError || !data?.signedUrl) return { name: p.name, status: "unavailable" as const, url: "" };
    return { name: p.name, status: "ok" as const, url: data.signedUrl };
  }));
  return { status: "ok" as const, items };
}
