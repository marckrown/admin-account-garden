import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn(), retrieve: vi.fn(), list: vi.fn(), signed: vi.fn(), query: vi.fn() }));
vi.mock("stripe", () => ({ default: class { checkout = { sessions: { create: mocks.create, retrieve: mocks.retrieve, listLineItems: mocks.list } }; } }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  from: () => ({ select: () => ({ in: (_key: string, ids: string[]) => ({ then: (resolve: (v: unknown) => void) => resolve(mocks.query(ids)), eq: () => Promise.resolve(mocks.query(ids)) }) }) }),
  storage: { from: () => ({ createSignedUrl: mocks.signed }) },
} }));
import { startCheckout, getDownload } from "@/lib/checkout.server";

const products = [
  { id: "one", name: "Script", price: 12.34, file_path: "one.zip" },
  { id: "two", name: "Map", price: 25, file_path: "two.zip" },
];
beforeEach(() => {
  vi.resetAllMocks();
  mocks.query.mockImplementation((ids: string[]) => ({ data: products.filter((p) => ids.includes(p.id)), error: null }));
  mocks.create.mockResolvedValue({ url: "https://checkout.stripe.com/example" });
  mocks.retrieve.mockResolvedValue({ payment_status: "paid", metadata: {} });
  mocks.list.mockResolvedValue({ data: products.map((p) => ({ description: p.name, price: { product: { metadata: { product_id: p.id } } } })) });
  mocks.signed.mockImplementation(async (path: string) => ({ data: { signedUrl: `https://files.example/${path}` }, error: null }));
});
describe("Multi-product purchases", () => {
  it("charges each distinct product once at the stored price", async () => {
    await startCheckout(["one", "two", "one"], "https://store.example");
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ mode: "payment", line_items: [
      { quantity: 1, price_data: { currency: "usd", unit_amount: 1234, product_data: { name: "Script", metadata: { product_id: "one" } } } },
      { quantity: 1, price_data: { currency: "usd", unit_amount: 2500, product_data: { name: "Map", metadata: { product_id: "two" } } } },
    ] }));
  });
  it("rejects an empty cart", async () => {
    await expect(startCheckout([], "https://store.example")).rejects.toThrow("Invalid cart");
    expect(mocks.create).not.toHaveBeenCalled();
  });
  it("does not silently charge a partial cart when a product is unavailable", async () => {
    await expect(startCheckout(["one", "missing"], "https://store.example")).rejects.toThrow("no longer available");
    expect(mocks.create).not.toHaveBeenCalled();
  });
  it("provides every purchased file after payment", async () => {
    expect(await getDownload("cs_paid")).toEqual({ status: "ok", items: products.map((p) => ({ name: p.name, status: "ok", url: `https://files.example/${p.file_path}` })) });
    expect(mocks.signed).toHaveBeenCalledTimes(2);
  });
  it("never provides files for an unpaid session", async () => {
    mocks.retrieve.mockResolvedValue({ payment_status: "unpaid" });
    expect(await getDownload("cs_unpaid")).toEqual({ status: "unpaid" });
    expect(mocks.signed).not.toHaveBeenCalled();
  });
  it("keeps older single-product order links working", async () => {
    mocks.retrieve.mockResolvedValue({ payment_status: "paid", metadata: { product_id: "one" } });
    expect(await getDownload("cs_old")).toEqual({ status: "ok", items: [{ name: "Script", status: "ok", url: "https://files.example/one.zip" }] });
    expect(mocks.list).not.toHaveBeenCalled();
  });
  it("keeps other downloads available when one file is not attached", async () => {
    mocks.query.mockReturnValue({ data: [products[0], { ...products[1], file_path: "" }], error: null });
    const result = await getDownload("cs_paid");
    expect(result).toMatchObject({ status: "ok", items: [{ status: "ok" }, { name: "Map", status: "nofile", url: "" }] });
  });
  it("does not show a broken download link when storage fails", async () => {
    mocks.signed.mockResolvedValue({ data: null, error: new Error("Unavailable") });
    expect(await getDownload("cs_paid")).toMatchObject({ status: "ok", items: [{ status: "unavailable", url: "" }, { status: "unavailable", url: "" }] });
  });
});