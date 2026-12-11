import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createCheckout } from "@/lib/checkout.functions";
import { productsQuery, settingsQuery, type Product } from "@/lib/store";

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

function BuyButton({ id, text }: { id: string; text: string }) {
  const start = useServerFn(createCheckout);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const go = async () => {
    setBusy(true); setErr(false);
    try { const { url } = await start({ data: { productId: id } }); window.location.href = url; }
    catch { setErr(true); setBusy(false); }
  };
  return (
    <div className="text-right">
      <button onClick={go} disabled={busy} className="rounded-md bg-primary px-4 py-2 text-sm font-bold uppercase text-primary-foreground hover:bg-primary/90 disabled:opacity-50">{busy ? "Loading…" : text}</button>
      {err && <p className="mt-1 text-xs text-destructive">Checkout unavailable, try again.</p>}
    </div>
  );
}

function ProductCard({ p, buyText }: { p: Product; buyText: string }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition hover:border-primary/60 hover:shadow-glow">
      <div className="relative aspect-video overflow-hidden bg-secondary">
        {p.image_url ? (
          <img src={p.image_url} alt={p.name} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
        ) : (
          <div className="stripes flex h-full items-center justify-center font-display text-3xl uppercase tracking-widest text-muted-foreground">
            {p.category}
          </div>
        )}
        {p.featured && (
          <span className="absolute left-3 top-3 rounded bg-primary px-2 py-0.5 text-xs font-bold uppercase text-primary-foreground">Featured</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
          <span>{p.category}</span><span>•</span><span>{p.framework}</span>
        </div>
        <h3 className="font-display text-2xl font-semibold leading-tight">{p.name}</h3>
        <p className="flex-1 text-sm text-muted-foreground">{p.description}</p>
        <div className="mt-3 flex items-center justify-between">
          <span className="font-display text-2xl font-bold text-primary">${Number(p.price).toFixed(2)}</span>
          <BuyButton id={p.id} text={buyText} />
        </div>
      </div>
    </article>
  );
}

function Index() {
  const { data: s } = useSuspenseQuery(settingsQuery);
  const { data: products } = useSuspenseQuery(productsQuery());
  const categories = ["All", ...Array.from(new Set(products.map((p) => p.category)))];
  const [cat, setCat] = useState("All");
  const shown = cat === "All" ? products : products.filter((p) => p.category === cat);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <span className="font-display text-2xl font-bold uppercase tracking-wider">
            <span className="text-primary">▮</span> {s.storeName}
          </span>
          <nav className="flex items-center gap-4 text-sm">
            <a href="#products" className="text-muted-foreground hover:text-foreground">Products</a>
            {s.discordUrl && <a href={s.discordUrl} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground">Discord</a>}
            <Link to="/admin" className="text-muted-foreground hover:text-foreground">Admin</Link>
          </nav>
        </div>
      </header>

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
          {shown.map((p) => <ProductCard key={p.id} p={p} buyText={s.buyButtonText} />)}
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
