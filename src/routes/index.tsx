import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createCheckout } from "@/lib/checkout.functions";
import { productsQuery, settingsQuery, type Product } from "@/lib/store";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ProductGallery } from "@/components/product-gallery";
import { ProductModal } from "@/components/product-modal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "RedLine Customs — FiveM Scripts, Maps & Vehicles" },
      { name: "description", content: "Premium FiveM scripts, MLOs and vehicles for QBCore, ESX and standalone servers." },
      { property: "og:title", content: "RedLine Customs — FiveM Store" },
      { property: "og:description", content: "Premium FiveM scripts, MLOs and vehicles." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(settingsQuery),
      context.queryClient.ensureQueryData(productsQuery()),
    ]),
  component: Index,
});

function ProductCard({ p, added, onAdd, onOpen }: { p: Product; added: boolean; onAdd: () => void; onOpen: () => void }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card transition hover:border-primary/60 hover:shadow-glow">
      <ProductGallery media={p.media} cover={p.image_url} name={p.name} category={p.category} featured={p.featured} />
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
          <span className="truncate">{p.category}</span><span>•</span><span className="truncate">{p.framework}</span>
        </div>
        <h3 className="h-[2lh] font-display text-2xl font-semibold leading-tight">
          {/* The ::after layer stretches this button over the whole card. */}
          <button type="button" onClick={onOpen} aria-haspopup="dialog" className="line-clamp-2 cursor-pointer break-words text-left after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring">{p.name}</button>
        </h3>
        <p className="line-clamp-3 h-[3lh] break-words text-sm text-muted-foreground">{p.description}</p>
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="font-display text-2xl font-bold text-primary">${Number(p.price).toFixed(2)}</span>
          <button onClick={onAdd} disabled={added} className="relative z-10 rounded-md bg-primary px-4 py-2 text-sm font-bold uppercase text-primary-foreground hover:bg-primary/90 disabled:opacity-60">{added ? "Added to cart" : "Add to cart"}</button>
        </div>
      </div>
    </article>
  );
}

function Index() {
  const hydrated = useHydrated();
  const { data: s } = useSuspenseQuery(settingsQuery);
  const { data: products } = useSuspenseQuery(productsQuery());
  const categories = ["All", ...Array.from(new Set(products.map((p) => p.category)))];
  const [cat, setCat] = useState("All");
  const shown = cat === "All" ? products : products.filter((p) => p.category === cat);
  const [cartIds, setCartIds] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const cart = products.filter((p) => cartIds.includes(p.id));
  const total = cart.reduce((sum, p) => sum + Math.round(Number(p.price) * 100), 0) / 100;
  const start = useServerFn(createCheckout);
  const checkout = useMutation({
    mutationFn: start,
    onSuccess: ({ url }) => { window.location.href = url; },
  });
  const add = (id: string) => {
    setCartIds((ids) => ids.includes(id) ? ids : [...ids, id]);
    checkout.reset();
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <span className="min-w-0 font-display text-2xl font-bold uppercase tracking-wider">
            <span className="text-primary">▮</span> {s.storeName}
          </span>
          <nav className="flex items-center gap-4 text-sm">
            <a href="#products" className="text-muted-foreground hover:text-foreground">Products</a>
            {s.discordUrl && <a href={s.discordUrl} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground">Discord</a>}
            <Link to="/admin" className="text-muted-foreground hover:text-foreground">Admin</Link>
            <button disabled={!hydrated} onClick={() => setCartOpen(true)} className="shrink-0 rounded-md border border-primary px-3 py-2 font-semibold text-primary disabled:opacity-50">Cart ({cart.length})</button>
          </nav>
        </div>
      </header>
      <Dialog open={cartOpen} onOpenChange={setCartOpen}>
        <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl border-border bg-card">
          <DialogTitle className="font-display text-3xl uppercase">Your cart</DialogTitle>
          <DialogDescription>Buy your resources together. Each product includes one digital copy.</DialogDescription>
          {cart.length === 0 ? <p className="py-8 text-center text-muted-foreground">Your cart is empty. Add a product to get started.</p> : <>
            <ul className="divide-y divide-border">
              {cart.map((p) => <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4">
                <div className="min-w-0"><p className="break-words font-semibold">{p.name}</p><p className="text-sm text-muted-foreground">${Number(p.price).toFixed(2)}</p></div>
                <button aria-label={`Remove ${p.name} from cart`} disabled={checkout.isPending} onClick={() => { setCartIds((ids) => ids.filter((id) => id !== p.id)); checkout.reset(); }} className="text-sm text-muted-foreground hover:text-destructive disabled:opacity-50">Remove</button>
              </li>)}
            </ul>
            <div className="flex justify-between border-t border-border pt-4 font-display text-2xl font-bold"><span>Total</span><span>${total.toFixed(2)}</span></div>
            <button disabled={checkout.isPending} onClick={() => checkout.mutate({ data: { productIds: cart.map((p) => p.id) } })} className="rounded-md bg-primary px-6 py-3 font-bold uppercase text-primary-foreground hover:bg-primary/90 disabled:opacity-50">{checkout.isPending ? "Opening checkout…" : "Checkout"}</button>
            {checkout.isError && <p role="alert" className="text-sm text-destructive">Checkout unavailable. Please try again.</p>}
            <p className="text-xs text-muted-foreground">Pay securely with Stripe. Your download links appear after payment.</p>
          </>}
          <button onClick={() => setCartOpen(false)} className="text-sm text-muted-foreground hover:text-foreground">Continue shopping</button>
        </DialogContent>
      </Dialog>

      <ProductModal product={products.find((p) => p.id === openId)} added={openId !== null && cartIds.includes(openId)} onAdd={add} onClose={() => setOpenId(null)} />

      <section className="hero-bg border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-24 md:py-32">
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.3em] text-primary">{s.tagline}</p>
          <h1 className="max-w-3xl font-display text-5xl font-bold uppercase leading-none md:text-7xl">{s.heroTitle}</h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">{s.heroText}</p>
          <a href="#products" className="mt-8 inline-block rounded-md bg-primary px-6 py-3 font-bold uppercase text-primary-foreground shadow-glow hover:bg-primary/90">{s.heroButton}</a>
        </div>
      </section>

      <section id="products" className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-4xl font-bold uppercase">Products</h2>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button key={c} onClick={() => setCat(c)} className={`rounded-full border px-4 py-1.5 text-sm ${cat === c ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}>{c}</button>
            ))}
          </div>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => <ProductCard key={p.id} p={p} added={cartIds.includes(p.id)} onAdd={() => add(p.id)} onOpen={() => setOpenId(p.id)} />)}
        </div>
        {shown.length === 0 && <p className="text-muted-foreground">No products yet.</p>}
      </section>

      <section className="border-t border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="font-display text-4xl font-bold uppercase">{s.aboutTitle}</h2>
          <p className="mt-4 max-w-2xl text-muted-foreground">{s.aboutText}</p>
        </div>
      </section>

      <footer className="border-t border-border px-4 py-8 text-center text-sm text-muted-foreground">
        © {s.storeName}. {s.footerText}
      </footer>
    </div>
  );
}
